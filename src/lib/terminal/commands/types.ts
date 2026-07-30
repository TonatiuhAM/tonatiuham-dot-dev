// Command contract — every command in core/ and fun/ implements this
import type { VFS } from "../vfs/vfs";

// Per-entry render hint used by `ls` to color directory/executable names
// without forcing every other command to adopt structured output.
// "prompt" is used only by the scrollback echo's path line (see
// terminalReducer.ts's buildPromptEchoLines) — never returned by a command.
// "banner" is used only by fastfetch's ASCII art rows (see
// commands/core/fastfetch.ts) — scoped to its own CSS class (.line-banner)
// so the ASCII art block can be scaled independently of body text via CSS
// container queries (theme.css), without affecting any other command's
// output styling.
// "banner-info" is used only by fastfetch's system-info lines (see
// commands/core/fastfetch.ts) — always stacked below the ASCII art rather
// than squeezed beside them, and needs its own CSS class
// (.line-banner-info) so it can wrap normally instead of inheriting
// .terminal's white-space: pre.
export type LineVariant =
  | "default"
  | "error"
  | "success"
  | "dir"
  | "executable"
  | "prompt"
  | "banner"
  | "banner-info";

// Discriminated union covering every shape a command can hand back to the
// executor/renderer. `pager`/`panel` aren't consumed until later phases, but
// the full union is defined now so those phases don't need a breaking change.
export type CommandResult =
  | {
      kind: "text";
      content: string;
      entries?: { text: string; variant: LineVariant }[];
      // Generic, command-agnostic timed-scrollback-animation mechanism: when
      // present and non-empty, useTerminal.ts's submit() dispatches each
      // frame's lines as a separate timed APPEND_LINES via scheduleFrames.ts
      // instead of the normal single-shot commandResultToLines path. Not
      // named `slFrames` — any future command can reuse this (D-06).
      frames?: { text: string; variant: LineVariant }[][];
    }
  | { kind: "pager"; content: string; filename: string; rendered: boolean }
  | { kind: "panel"; panelType: "cmatrix" | "tetris" }
  | { kind: "clear" }
  | { kind: "error"; message: string };

export interface TerminalContext {
  vfs: VFS;
  print: (line: string) => void;
  clear: () => void;
  // Session command history (most recent last) — consumed by future commands
  // needing recall (e.g. `history`, tab-completion), not by Phase 2 commands.
  history: readonly string[];
  // Execution-time snapshot of "is a panel currently open," read fresh from
  // live reducer state at each command dispatch (see useTerminal.ts's
  // `submit`). Unlike the removed `isMobile` — a static device-capability
  // flag decided once and cached, unable to react to a LATER-opened panel —
  // this field is accurate for whichever moment the command actually runs:
  // always `false` for fastfetch's auto-run at mount (no panel can be open
  // yet at that point) and correctly `true` if the user manually re-types
  // `fastfetch` while a panel is already open.
  hasActivePanel?: boolean;
}

export interface Command {
  name: string;
  description: string;
  execute(args: string[], stdin: string, ctx: TerminalContext): CommandResult;
}
