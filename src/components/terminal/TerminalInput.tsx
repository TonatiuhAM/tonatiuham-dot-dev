// Controlled input field; forwards Enter to the executor.
//
// Cursor positioning: the real <input> is made fully invisible (opacity: 0)
// and absolutely positioned to cover the whole prompt line — it still
// receives focus/typing/click normally, it's just not what's painted. What
// *is* painted is `value` mirrored into a plain text span, with the block
// cursor rendered immediately after it. This makes the block track the end
// of the typed text as it grows, instead of sitting at a fixed offset
// determined by the native input's own (unrelated) box width — the accepted
// simplification from Especificaciones/diseno-general.md is that the cursor
// always sits at end-of-text, never mid-string, so a plain trailing span is
// sufficient (no need to track the native caret's mid-string index).
//
// Desktop-only autofocus (Especificaciones/diseno-general.md "Mobile UX"):
// a real mouse/hover-capable pointer is what "desktop" means here — a
// touchscreen device must never have its virtual keyboard forced open on
// page load. The focus attempt is retried on the next animation frame and
// again after a short timeout, since a same-tick `.focus()` call during
// initial hydration has been observed to silently no-op in real browsers
// (not reproducible under jsdom) if the element hasn't finished layout yet.
import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";

export default function TerminalInput({
  onSubmit,
  historyPrev,
  historyNext,
  onHistoryReset,
  inputRef: externalRef,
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
}) {
  const [value, setValue] = useState("");
  const ownRef = useRef<HTMLInputElement>(null);
  const inputRef = externalRef ?? ownRef;

  useEffect(() => {
    function tryFocus() {
      const isDesktop =
        typeof window !== "undefined" &&
        window.matchMedia("(hover: hover) and (pointer: fine)").matches;
      if (isDesktop) inputRef.current?.focus();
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
    // across renders (a ref object never changes identity), so omitting it
    // from deps doesn't risk a stale closure.
  }, []);

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      onSubmit(value);
      onHistoryReset?.();
      setValue("");
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      const recalled = historyPrev();
      if (recalled !== undefined) setValue(recalled);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const recalled = historyNext();
      if (recalled !== undefined) setValue(recalled);
      return;
    }
  }

  return (
    <span className="terminal-input-wrapper">
      <span className="terminal-input-mirror">{value}</span>
      <span className="cursor-block" />
      <input
        ref={inputRef}
        className="terminal-input"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        autoComplete="off"
        spellCheck={false}
        aria-label="Terminal command input"
      />
    </span>
  );
}
