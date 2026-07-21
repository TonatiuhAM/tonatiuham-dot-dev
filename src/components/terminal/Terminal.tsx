// Root terminal component — composes Prompt + Output + Input, owns the VFS
// instance. This is the single place in the app that imports commands/init
// for its side effect (command registration) — no other file should.
import "../../lib/terminal/commands/init";
import { useEffect, useRef, useState } from "react";
import { buildTree } from "../../lib/terminal/vfs/build-tree";
import { VFS } from "../../lib/terminal/vfs/vfs";
import ChipBar from "./ChipBar";
import { useCommandHistory } from "./hooks/useCommandHistory";
import { useIsMobile } from "./hooks/useIsMobile";
import { useKeyboardInset } from "./hooks/useKeyboardInset";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { useTerminal } from "./hooks/useTerminal";
import Pager from "./Pager";
import PanelShell from "./PanelShell";
import TerminalInput, { type TerminalInputHandle } from "./TerminalInput";
import TerminalOutput from "./TerminalOutput";
import TerminalPrompt from "./TerminalPrompt";

export default function Terminal() {
  const [vfs, setVfs] = useState<VFS | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputActionsRef = useRef<TerminalInputHandle | null>(null);
  const isMobile = useIsMobile();
  useKeyboardInset();

  // Resolves buildTree()'s Promise<DirNode> into a live VFS instance.
  // import.meta.glob({ eager: true }) means this resolves within a
  // microtask, so no visible loading UI is needed — the shell below
  // renders unconditionally and useTerminal(null)'s submit safely no-ops
  // during the brief unresolved window.
  useEffect(() => {
    buildTree().then((root) => setVfs(new VFS(root, ["home", "tonatiuham"])));
  }, []);

  const terminal = useTerminal(vfs, isMobile);
  const history = useCommandHistory(terminal.history);

  // Auto-runs `fastfetch` exactly once, the first time `vfs` transitions
  // from null to non-null. Guarded with a ref (not state) so React 18/19
  // Strict-Mode's intentional dev double-invoke never runs it twice.
  const hasRunFastfetch = useRef(false);
  useEffect(() => {
    if (vfs === null || hasRunFastfetch.current) return;
    hasRunFastfetch.current = true;
    terminal.submit("fastfetch");
    // `terminal.submit` intentionally excluded from deps — it's a fresh
    // closure every render (useTerminal isn't memoized), and including it
    // would re-fire this effect (and the ref guard would then no-op it
    // anyway, but omitting it keeps intent clear: this effect keys on vfs).
  }, [vfs]);

  // Disabled while the pager is open (always full-screen) or while a panel
  // is open on mobile (where PanelShell also fully replaces the terminal —
  // see the isMobile branch below). On desktop, a panel only occupies the
  // right-hand 45% split; the terminal pane stays fully rendered, focused,
  // and interactive in the other 55%, so shortcuts must keep working there
  // (WR-05, 05-REVIEW.md) — disabling them unconditionally whenever any
  // panel was open was broader than the actual full-screen-overlay cases
  // this guard exists for.
  useKeyboardShortcuts(
    { onClear: terminal.clearOutput },
    terminal.pagerOpen === null && (terminal.activePanel === null || !isMobile),
  );

  // Reused unchanged in both the no-panel case and the desktop-split case
  // below — never duplicated inline in two places.
  const terminalMain = (
    <>
      <TerminalOutput lines={terminal.lines} />
      <TerminalPrompt cwd={terminal.cwd}>
        <TerminalInput
          onSubmit={terminal.submit}
          historyPrev={history.prev}
          historyNext={history.next}
          onHistoryReset={history.reset}
          inputRef={inputRef}
          vfs={vfs}
          onAmbiguousCompletion={terminal.appendCompletionCandidates}
          actionsRef={inputActionsRef}
        />
      </TerminalPrompt>
      {isMobile && <ChipBar onSubmit={terminal.submit} actionsRef={inputActionsRef} />}
    </>
  );

  // CR-02: clicking to refocus the hidden input, same as clicking inside a
  // real terminal window — EXCEPT when the click is the mouseup that ends a
  // drag-selection: focusing the hidden input would collapse the selection
  // before the user can copy it (WR-03 in a prior review round), so a
  // non-collapsed selection skips the refocus. Extracted to a shared handler
  // (rather than living inline on the outer `.terminal` wrapper) so it can be
  // scoped to only the terminal pane in the desktop split-view branch below —
  // see refocusOnClick's own comment for why that scoping matters.
  const refocusOnClick = () => {
    const sel = window.getSelection();
    if (sel === null || sel.isCollapsed) inputRef.current?.focus();
  };

  return (
    // Scrollback sits above; the live two-line prompt (path + input) always
    // renders last, at the bottom — matches the mental model of "history
    // above, cursor below" that a real terminal emulator has.
    //
    // CR-02: this outer `.terminal` wrapper used to carry the refocus-on-click
    // handler directly and unconditionally, which wrapped the ENTIRE
    // subtree — including PanelShell in the desktop split-view branch below.
    // Since PanelShell never calls stopPropagation(), any click anywhere
    // inside the panel pane bubbled up here and stole focus back to the
    // terminal's hidden input, contradicting the locked "focus follows mouse"
    // spec (clicking inside the panel must not hand focus back to the
    // terminal — only the mouse leaving the panel does).
    //
    // Fix: only attach the handler here when there's no risk of a PanelShell
    // sibling in this subtree (pager view, mobile panel view — which fully
    // replaces the terminal — or the plain no-overlay view). In the desktop
    // split-view branch, `onClick` is omitted here and instead attached
    // directly to `.pane--terminal` below, so it never fires for clicks
    // inside the sibling `PanelShell`. Kept as a conditional prop (not an
    // extra wrapper <div>) so `TerminalOutput`/`TerminalPrompt` remain direct
    // flex children of `.terminal` in the plain-view case — an extra wrapper
    // would break `.terminal-output`'s `flex: 1 1 auto` / `.terminal-prompt`'s
    // `flex: 0 0 auto` sizing (theme.css), since those rules target immediate
    // children of the flex container.
    <div
      className="terminal"
      onClick={isMobile || terminal.activePanel === null ? refocusOnClick : undefined}
    >
      {terminal.pagerOpen !== null ? (
        <Pager state={terminal.pagerOpen} onClose={terminal.closePager} isMobile={isMobile} />
      ) : terminal.activePanel !== null ? (
        isMobile ? (
          <PanelShell state={terminal.activePanel} onClose={terminal.closePanel} />
        ) : (
          <div className="split-container">
            <div
              className="pane pane--terminal"
              onMouseEnter={() => inputRef.current?.focus()}
              onClick={refocusOnClick}
            >
              {terminalMain}
            </div>
            <PanelShell state={terminal.activePanel} onClose={terminal.closePanel} />
          </div>
        )
      ) : (
        terminalMain
      )}
    </div>
  );
}
