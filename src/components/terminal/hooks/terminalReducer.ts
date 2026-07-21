// Pure, dependency-free reducer for terminal output/history state.
// Zero DOM/React imports — fully unit-testable under plain Node Vitest.
import type { CommandResult, LineVariant } from "../../../lib/terminal/commands/types";

export interface OutputLine {
  id: number;
  text: string;
  variant: LineVariant;
}

// Data backing an open pager overlay — sourced directly from a kernel
// `CommandResult` of kind "pager" (see useTerminal.ts's OPEN_PAGER dispatch).
export interface PagerData {
  filename: string;
  content: string;
  rendered: boolean;
}

// Data backing an open panel overlay — sourced directly from a kernel
// `CommandResult` of kind "panel" (see useTerminal.ts's OPEN_PANEL dispatch).
export interface PanelData {
  panelType: "cmatrix" | "tetris";
}

export interface TerminalState {
  lines: OutputLine[];
  nextLineId: number;
  commandHistory: string[];
  pagerOpen: PagerData | null;
  activePanel: PanelData | null;
}

export type TerminalAction =
  | { type: "APPEND_LINES"; lines: { text: string; variant: LineVariant }[] }
  | { type: "CLEAR" }
  | { type: "PUSH_HISTORY"; command: string }
  | { type: "OPEN_PAGER"; pager: PagerData }
  | { type: "CLOSE_PAGER" }
  | { type: "OPEN_PANEL"; panel: PanelData }
  | { type: "CLOSE_PANEL" };

// UI-06: hard cap on retained output lines regardless of how much a single
// command or session produces.
const MAX_LINES = 500;

export const initialTerminalState: TerminalState = {
  lines: [],
  nextLineId: 0,
  commandHistory: [],
  pagerOpen: null,
  activePanel: null,
};

export function terminalReducer(state: TerminalState, action: TerminalAction): TerminalState {
  switch (action.type) {
    case "APPEND_LINES": {
      const newLines: OutputLine[] = action.lines.map((line, i) => ({
        id: state.nextLineId + i,
        text: line.text,
        variant: line.variant,
      }));
      // Ids always advance by the full appended count, even though the
      // combined array is sliced to MAX_LINES — evicted lines never have
      // their ids reused.
      return {
        ...state,
        lines: [...state.lines, ...newLines].slice(-MAX_LINES),
        nextLineId: state.nextLineId + action.lines.length,
      };
    }
    case "CLEAR":
      // Matches real shell `clear`: history and id counter survive.
      return { ...state, lines: [] };
    case "PUSH_HISTORY":
      return { ...state, commandHistory: [...state.commandHistory, action.command] };
    case "OPEN_PAGER":
      // WR-01: OPEN_PAGER and OPEN_PANEL are mutually exclusive — each clears
      // the other. Without this, a desktop split-view panel could stay open
      // in state underneath a pager opened via the still-focused terminal
      // input (e.g. `about` while `cmatrix` is active); Terminal.tsx's render
      // ternary gives pagerOpen priority so PanelShell silently unmounts, but
      // closing the pager (CLOSE_PAGER only clears pagerOpen) would then fall
      // through to the still-non-null activePanel and resurrect a panel the
      // user never explicitly reopened.
      return { ...state, pagerOpen: action.pager, activePanel: null };
    case "CLOSE_PAGER":
      return { ...state, pagerOpen: null };
    case "OPEN_PANEL":
      // Plain-assignment replace is PANEL-03's entire single-slot mechanic —
      // no "already open" branching needed, matching OPEN_PAGER above.
      // Also clears pagerOpen for the same mutual-exclusivity reason as
      // OPEN_PAGER above (WR-01).
      return { ...state, activePanel: action.panel, pagerOpen: null };
    case "CLOSE_PANEL":
      return { ...state, activePanel: null };
    default:
      return state;
  }
}

// Builds the two-line prompt echo (path line + `❯ cmd`) recorded into
// scrollback at submission time. `cwd` must be captured BEFORE the command
// runs — a `cd` inside the command itself must not retroactively rewrite the
// path shown for the command that changed it, matching real shell behavior.
export function buildPromptEchoLines(
  cwd: string,
  input: string,
): { text: string; variant: LineVariant }[] {
  return [
    { text: `tonatiuham@portfolio:${cwd}`, variant: "prompt" },
    { text: `❯ ${input}`, variant: "default" },
  ];
}

// Note: block-to-block spacing is NOT done with fake blank OutputLines —
// a completely empty text node renders as a genuinely empty <div> in real
// browsers (no text, no strut), which collapses to 0 height regardless of
// line-height (jsdom's lack of layout meant this bug wasn't visible under
// Vitest). Instead, spacing is a CSS margin-top on .line-prompt (the path
// line every buildPromptEchoLines call emits first) in theme.css — a real
// box with real content always has real height.

// Translates a kernel CommandResult into the flat line descriptors the
// reducer's APPEND_LINES action expects.
export function commandResultToLines(
  result: CommandResult,
): { text: string; variant: LineVariant }[] {
  switch (result.kind) {
    case "error":
      return [{ text: result.message, variant: "error" }];
    case "clear":
      return [];
    case "text":
      if (result.entries) return result.entries;
      if (result.content === "") return [];
      return result.content
        .split("\n")
        .map((line) => ({ text: line, variant: "default" as LineVariant }));
    case "panel":
      // Dead code in practice: useTerminal.ts intercepts 'panel' results
      // before commandResultToLines is ever called (see OPEN_PANEL dispatch)
      // and routes them into TerminalState.activePanel instead of scrollback.
      // Kept only so this switch remains exhaustive for TypeScript.
      return [];
    case "pager":
      // Dead code in practice: useTerminal.ts intercepts 'pager' results
      // before commandResultToLines is ever called (see OPEN_PAGER dispatch)
      // and routes them into TerminalState.pagerOpen instead of scrollback.
      // Kept only so this switch remains exhaustive for TypeScript.
      return [];
  }
}
