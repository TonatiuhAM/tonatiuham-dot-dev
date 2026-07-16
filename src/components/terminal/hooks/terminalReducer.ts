// Pure, dependency-free reducer for terminal output/history state.
// Zero DOM/React imports — fully unit-testable under plain Node Vitest.
import type { CommandResult, LineVariant } from "../../../lib/terminal/commands/types";

export interface OutputLine {
  id: number;
  text: string;
  variant: LineVariant;
}

export interface TerminalState {
  lines: OutputLine[];
  nextLineId: number;
  commandHistory: string[];
}

export type TerminalAction =
  | { type: "APPEND_LINES"; lines: { text: string; variant: LineVariant }[] }
  | { type: "CLEAR" }
  | { type: "PUSH_HISTORY"; command: string };

// UI-06: hard cap on retained output lines regardless of how much a single
// command or session produces.
const MAX_LINES = 500;

export const initialTerminalState: TerminalState = {
  lines: [],
  nextLineId: 0,
  commandHistory: [],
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

// How many blank lines separate one executed command's block from the next.
// A single blank line read as too little margin in practice — two reads as
// a clear paragraph break between commands.
const BLANK_SEPARATOR_LINE_COUNT = 2;

// Blank separator lines go after every executed command's block so
// consecutive commands aren't visually fused together. Two cases return []
// (no separator): a blank Enter press (nothing was "executed", matches
// Especificaciones/parser.md §3.2 — no output line, just a fresh prompt),
// and `clear` (its CLEAR action already wiped the buffer; appending blank
// lines after would leave them as the sole orphaned entries).
export function buildBlankSeparatorLines(
  input: string,
  result: { kind: string },
): { text: string; variant: LineVariant }[] {
  if (input.trim() === "" || result.kind === "clear") return [];
  return Array.from({ length: BLANK_SEPARATOR_LINE_COUNT }, () => ({
    text: "",
    variant: "default" as LineVariant,
  }));
}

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
      // Phase 3 has no panel UI yet (see 03-CONTEXT.md domain boundary) —
      // panel commands surface a placeholder line instead of opening a panel.
      return [
        {
          text: `${result.panelType}: el panel interactivo llega en la Fase 6, todavia no hay nada que ver aqui`,
          variant: "default",
        },
      ];
    case "pager":
      // Defensive — no Phase 3 command returns this kind, but the switch
      // must be exhaustive for TypeScript.
      return [{ text: `${result.filename}: el pager llega en la Fase 4`, variant: "default" }];
  }
}
