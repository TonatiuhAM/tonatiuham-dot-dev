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

  // Disabled while the pager or a panel is open so Ctrl+L/Ctrl+C don't fire
  // underneath the full-screen pager overlay or the panel shell.
  useKeyboardShortcuts(
    { onClear: terminal.clearOutput },
    terminal.pagerOpen === null && terminal.activePanel === null,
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

  return (
    // Scrollback sits above; the live two-line prompt (path + input) always
    // renders last, at the bottom — matches the mental model of "history
    // above, cursor below" that a real terminal emulator has. Clicking
    // anywhere in this area (blank space or scrollback) returns focus to the
    // live input, same as clicking inside a real terminal window — EXCEPT
    // when the click is the mouseup that ends a drag-selection: focusing the
    // hidden input would collapse the selection before the user can copy it
    // (WR-03), so a non-collapsed selection skips the refocus.
    <div
      className="terminal"
      onClick={() => {
        const sel = window.getSelection();
        if (sel === null || sel.isCollapsed) inputRef.current?.focus();
      }}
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
