// Pure, dependency-free reducer for terminal output/history state.
// Zero DOM/React imports — fully unit-testable under plain Node Vitest.
//
// STUB (RED phase): signatures only, not yet implemented.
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

export const initialTerminalState: TerminalState = {
  lines: [],
  nextLineId: 0,
  commandHistory: [],
};

export function terminalReducer(state: TerminalState, _action: TerminalAction): TerminalState {
  return state;
}

export function commandResultToLines(
  _result: CommandResult,
): { text: string; variant: LineVariant }[] {
  return [];
}
