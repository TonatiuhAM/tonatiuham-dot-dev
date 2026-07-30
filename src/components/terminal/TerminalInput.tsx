// Controlled input field; forwards Enter to the executor.
//
// Cursor positioning: the real <input> is made fully invisible (opacity: 0)
// and absolutely positioned to cover the whole prompt line — it still
// receives focus/typing/click normally, it's just not what's painted. What
// *is* painted is `value` split at the real caret index (splitAtCursor,
// D-04) into a `before` span, the block cursor overlaying the character at
// the caret (`atChar`), then an `after` span with that character consumed —
// so the visual block tracks the native <input>'s actual selectionStart on
// Left/Right/Home/End/click/select, not just append-at-end. `cursorPos`
// state is kept in sync on every native key event that can move the caret
// (onKeyUp — the native selectionStart has not moved yet at onKeyDown time)
// and on click/select, plus explicitly set to end-of-value after every
// imperative setValue-only path (history recall, Tab completion) and to 0
// after Enter clears the input, matching real-shell behavior.
//
// Desktop-only autofocus (Especificaciones/diseno-general.md "Mobile UX"):
// a real mouse/hover-capable pointer is what "desktop" means here — a
// touchscreen device must never have its virtual keyboard forced open on
// page load. The focus attempt is retried on the next animation frame and
// again after a short timeout, since a same-tick `.focus()` call during
// initial hydration has been observed to silently no-op in real browsers
// (not reproducible under jsdom) if the element hasn't finished layout yet.
import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { computeCompletion } from "../../lib/terminal/completion/computeCompletion";
import type { VFS } from "../../lib/terminal/vfs/vfs";
import { useIsMobile } from "./hooks/useIsMobile";
import { splitAtCursor } from "./splitAtCursor";

// Imperative action surface exposed via `actionsRef`, so a UI trigger other
// than a physical keypress (Plan 05-02's mobile ChipBar Tab/history buttons)
// can invoke the exact same logic as the keyboard branches below — one
// implementation, two triggers (D-02).
export interface TerminalInputHandle {
  triggerTab: () => void;
  triggerHistoryPrev: () => void;
  triggerHistoryNext: () => void;
}

export default function TerminalInput({
  onSubmit,
  historyPrev,
  historyNext,
  onHistoryReset,
  inputRef: externalRef,
  vfs = null,
  onAmbiguousCompletion,
  actionsRef,
}: {
  onSubmit: (input: string) => void;
  historyPrev: () => string | undefined;
  historyNext: () => string | undefined;
  // Resets the Arrow-Up recall cursor after every submit — real shells always
  // restart history navigation from the newest entry after Enter.
  onHistoryReset?: () => void;
  // Optional: lets a parent (Terminal.tsx) refocus this exact input when the
  // user clicks anywhere else in the terminal area.
  inputRef?: RefObject<HTMLInputElement | null>;
  // Live VFS instance — needed by computeCompletion() for position-N
  // (cwd-entry) matches. Null during the brief pre-load window before the
  // build-time VFS resolves (mirrors useTerminal(vfs)'s own null guard).
  vfs?: VFS | null;
  // Called with a sorted candidate list when Tab-completion is ambiguous —
  // the parent routes this into scrollback (see useTerminal's
  // appendCompletionCandidates).
  onAmbiguousCompletion?: (candidates: string[]) => void;
  // Optional: exposes triggerTab/triggerHistoryPrev/triggerHistoryNext so a
  // non-keyboard UI trigger can invoke the same logic as this component's own
  // keyboard handlers. Left unconsumed until Plan 05-02's ChipBar.
  actionsRef?: RefObject<TerminalInputHandle | null>;
}) {
  const [value, setValue] = useState("");
  const [cursorPos, setCursorPos] = useState(0);
  const ownRef = useRef<HTMLInputElement>(null);
  const inputRef = externalRef ?? ownRef;
  const isMobile = useIsMobile();

  // Reads the native caret position after the browser has already applied
  // whatever moved it (keyup, click, or a selection change) and mirrors it
  // into cursorPos state for splitAtCursor to render against.
  function syncCursor(el: HTMLInputElement) {
    setCursorPos(el.selectionStart ?? el.value.length);
  }

  useEffect(() => {
    function tryFocus() {
      if (!isMobile) inputRef.current?.focus();
    }
    tryFocus();
    const raf =
      typeof requestAnimationFrame === "function" ? requestAnimationFrame(tryFocus) : undefined;
    const timeout = setTimeout(tryFocus, 50);
    return () => {
      if (raf !== undefined) cancelAnimationFrame(raf);
      clearTimeout(timeout);
    };
    // Intentionally runs once on mount only — re-running on every keystroke
    // re-render would fight the user for focus. `inputRef` itself is stable
    // across renders (a ref object never changes identity). `isMobile` is
    // captured from the mount-time render, but the retry window (rAF + 50ms)
    // is far shorter than any realistic hover/pointer capability change, so
    // omitting it from deps doesn't risk an observable stale value.
  }, []);

  function recallPrev() {
    const recalled = historyPrev();
    // History recall is an imperative setValue-only path (no native key
    // event moves the caret) — real shells always land recalled text with
    // the caret at the end, so set cursorPos to match explicitly.
    if (recalled !== undefined) {
      setValue(recalled);
      setCursorPos(recalled.length);
    }
  }

  function recallNext() {
    const recalled = historyNext();
    if (recalled !== undefined) {
      setValue(recalled);
      setCursorPos(recalled.length);
    }
  }

  // Mirrors real bash: unique match completes silently in-place, ambiguous
  // match prints the candidate list without touching the typed text, no
  // match is a silent no-op. `vfs` guards the brief pre-load window before
  // the build-time VFS resolves.
  function completeTab() {
    if (vfs === null) return;
    const result = computeCompletion(value, vfs);
    if (result.type === "unique") {
      // Another imperative setValue-only path — completed text always lands
      // with the caret at the end, matching real-shell behavior.
      setValue(result.completedInput);
      setCursorPos(result.completedInput.length);
    } else if (result.type === "ambiguous") {
      onAmbiguousCompletion?.(result.candidates);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      onSubmit(value);
      onHistoryReset?.();
      setValue("");
      setCursorPos(0);
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      recallPrev();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      recallNext();
      return;
    }
    if (e.key === "Tab") {
      e.preventDefault();
      completeTab();
      return;
    }
  }

  // Runs every render (not inside useEffect) so the ref always holds the
  // latest closures over `value`/`vfs` — mirrors the existing plain-object
  // "ref as prop" style already used for `inputRef` above, intentionally not
  // React.forwardRef/useImperativeHandle (no new pattern introduced here).
  if (actionsRef) {
    actionsRef.current = {
      triggerTab: completeTab,
      triggerHistoryPrev: recallPrev,
      triggerHistoryNext: recallNext,
    };
  }

  const { before, atChar, after } = splitAtCursor(value, cursorPos);

  return (
    <span className="terminal-input-wrapper">
      <span className="terminal-input-mirror">{before}</span>
      <span className="cursor-block">{atChar}</span>
      <span className="terminal-input-mirror">{after}</span>
      <input
        ref={inputRef}
        className="terminal-input"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          syncCursor(e.currentTarget);
        }}
        onKeyDown={handleKeyDown}
        onKeyUp={(e) => syncCursor(e.currentTarget)}
        onClick={(e) => syncCursor(e.currentTarget)}
        onSelect={(e) => syncCursor(e.currentTarget)}
        autoComplete="off"
        spellCheck={false}
        aria-label="Terminal command input"
      />
    </span>
  );
}
