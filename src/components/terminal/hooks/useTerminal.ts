// Central hook: owns output/history state via terminalReducer, parses and
// executes user input against a live VFS, and dispatches the resulting
// lines. This is the concrete useReducer consumer that satisfies UI-01 —
// the point where the kernel (parser + executor + VFS) and the pure React
// state layer (Plan 03-02's reducer) actually meet.
import { useCallback, useReducer } from "react";
import { execute } from "../../../lib/terminal/executor";
import { parse } from "../../../lib/terminal/parser/parser";
import type { VFS } from "../../../lib/terminal/vfs/vfs";
import type { TerminalContext } from "../../../lib/terminal/commands/types";
import {
  buildPromptEchoLines,
  commandResultToLines,
  initialTerminalState,
  terminalReducer,
  type OutputLine,
  type PagerData,
  type PanelData,
} from "./terminalReducer";
import { scheduleFrames } from "./scheduleFrames";

export interface UseTerminalResult {
  lines: OutputLine[];
  cwd: string;
  submit: (input: string) => void;
  clearOutput: () => void;
  history: readonly string[];
  pagerOpen: PagerData | null;
  closePager: () => void;
  activePanel: PanelData | null;
  closePanel: () => void;
  // Routes an ambiguous Tab-completion candidate list into scrollback as a
  // single default-variant line — matches UI-SPEC's Copywriting Contract
  // (space-separated, no framing sentence).
  appendCompletionCandidates: (candidates: string[]) => void;
}

export function useTerminal(vfs: VFS | null): UseTerminalResult {
  const [state, dispatch] = useReducer(terminalReducer, initialTerminalState);

  const submit = (input: string): void => {
    // Guards the brief pre-load window before the build-time VFS is ready
    // (see Plan 03-10's Pitfall-1 resolution) — no-op rather than crash.
    if (vfs === null) return;

    // Echo the full two-line prompt (path + `❯ cmd`) into scrollback first,
    // matching a real shell's prompt-line-stays-visible behavior. `cwd` is
    // read BEFORE parse/execute so a `cd` inside this command can't
    // retroactively change the path this echo displays.
    const cwdAtSubmission = vfs.cwd;
    dispatch({ type: "APPEND_LINES", lines: buildPromptEchoLines(cwdAtSubmission, input) });

    // Real shells don't record blank Enter presses in history.
    if (input.trim() !== "") {
      dispatch({ type: "PUSH_HISTORY", command: input });
    }

    const parsed = parse(input);
    if ("kind" in parsed) {
      dispatch({ type: "APPEND_LINES", lines: [{ text: parsed.message, variant: "error" }] });
      return;
    }

    // `history` here is the state captured BEFORE this submission's
    // PUSH_HISTORY dispatch takes effect — matches real shells, where
    // running `history` mid-command never shows itself.
    const ctx: TerminalContext = {
      vfs,
      print: () => {},
      clear: () => dispatch({ type: "CLEAR" }),
      history: state.commandHistory,
      // Live read of reducer state at dispatch time — accurate for whatever
      // moment this command actually runs (see TerminalContext.hasActivePanel).
      hasActivePanel: state.activePanel !== null,
    };

    const result = execute(parsed, ctx);
    if (result.kind === "pager") {
      dispatch({
        type: "OPEN_PAGER",
        pager: { filename: result.filename, content: result.content, rendered: result.rendered },
      });
      return;
    }
    if (result.kind === "panel") {
      dispatch({ type: "OPEN_PANEL", panel: { panelType: result.panelType } });
      return;
    }
    // Generic frames-check (D-06's animation mechanism) — any command
    // returning `frames` (e.g. sl's train) gets timed scrollback appends
    // instead of the normal single-shot APPEND_LINES below; not sl-specific.
    if (result.kind === "text" && result.frames && result.frames.length > 0) {
      scheduleFrames(result.frames, (lines) => dispatch({ type: "APPEND_LINES", lines }));
      return;
    }
    const lines = commandResultToLines(result);
    if (lines.length > 0) {
      dispatch({ type: "APPEND_LINES", lines });
    }
    // Block-to-block spacing is a CSS margin-top on .line-prompt (theme.css)
    // applied to every new command's path-echo line — not a fake blank
    // OutputLine here (a truly empty line renders as a 0-height <div> in
    // real browsers, see terminalReducer.ts's note above
    // buildPromptEchoLines).
  };

  // WR-03: these were previously inline arrow function literals, so
  // useTerminal() returned a brand-new function reference for each of these
  // on every render (this hook itself re-runs on every Terminal render).
  // Consumers effect-depend on these (e.g. PanelShell's touch-gesture effect
  // depends on `[onClose]`, usePanelKeys's effect depends on `[handlers]`
  // where `handlers` wraps one of these) — an unstable reference tears down
  // and re-adds native listeners on every parent re-render, not just on
  // mount/unmount. For the touch-gesture effect specifically this was a
  // correctness bug, not just wasted work: `startY` reset to 0 every time the
  // listener was torn down and recreated mid-gesture. `dispatch` from
  // `useReducer` is itself referentially stable across renders, so these
  // callbacks have an empty dependency array.
  const clearOutput = useCallback(() => dispatch({ type: "CLEAR" }), []);
  const closePager = useCallback(() => dispatch({ type: "CLOSE_PAGER" }), []);
  const closePanel = useCallback(() => dispatch({ type: "CLOSE_PANEL" }), []);
  const appendCompletionCandidates = useCallback(
    (candidates: string[]) =>
      dispatch({ type: "APPEND_LINES", lines: [{ text: candidates.join(" "), variant: "default" }] }),
    [],
  );

  return {
    lines: state.lines,
    cwd: vfs?.cwd ?? "",
    submit,
    clearOutput,
    history: state.commandHistory,
    pagerOpen: state.pagerOpen,
    closePager,
    activePanel: state.activePanel,
    closePanel,
    appendCompletionCandidates,
  };
}
