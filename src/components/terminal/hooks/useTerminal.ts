// Central hook: owns output/history state via terminalReducer, parses and
// executes user input against a live VFS, and dispatches the resulting
// lines. This is the concrete useReducer consumer that satisfies UI-01 —
// the point where the kernel (parser + executor + VFS) and the pure React
// state layer (Plan 03-02's reducer) actually meet.
import { useReducer } from "react";
import { execute } from "../../../lib/terminal/executor";
import { parse } from "../../../lib/terminal/parser/parser";
import type { VFS } from "../../../lib/terminal/vfs/vfs";
import type { TerminalContext } from "../../../lib/terminal/commands/types";
import {
  buildBlankSeparatorLines,
  buildPromptEchoLines,
  commandResultToLines,
  initialTerminalState,
  terminalReducer,
  type OutputLine,
} from "./terminalReducer";

export interface UseTerminalResult {
  lines: OutputLine[];
  cwd: string;
  submit: (input: string) => void;
  clearOutput: () => void;
  history: readonly string[];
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
      const separator = buildBlankSeparatorLines(input, parsed);
      if (separator.length > 0) {
        dispatch({ type: "APPEND_LINES", lines: separator });
      }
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
    };

    const result = execute(parsed, ctx);
    const lines = commandResultToLines(result);
    if (lines.length > 0) {
      dispatch({ type: "APPEND_LINES", lines });
    }
    // Blank lines between this command's block and the next one (see
    // buildBlankSeparatorLines's doc comment for the `clear`/blank-Enter
    // exclusions).
    const separator = buildBlankSeparatorLines(input, result);
    if (separator.length > 0) {
      dispatch({ type: "APPEND_LINES", lines: separator });
    }
  };

  return {
    lines: state.lines,
    cwd: vfs?.cwd ?? "",
    submit,
    clearOutput: () => dispatch({ type: "CLEAR" }),
    history: state.commandHistory,
  };
}
