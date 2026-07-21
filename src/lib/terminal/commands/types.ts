// Command contract — every command in core/ and fun/ implements this
import type { VFS } from "../vfs/vfs";

// Per-entry render hint used by `ls` to color directory/executable names
// without forcing every other command to adopt structured output.
// "prompt" is used only by the scrollback echo's path line (see
// terminalReducer.ts's buildPromptEchoLines) — never returned by a command.
// "banner" is used only by fastfetch's composed rows (see
// commands/core/fastfetch.ts) — scoped to its own CSS class (.line-banner)
// so the ASCII art block can be scaled down independently of body text on
// mobile (Task 3 checkpoint round 2, Plan 05-02) without affecting any
// other command's output styling.
// "banner-info" is used only by fastfetch's system-info lines when rendered
// on mobile (Task 3 checkpoint round 4, Plan 05-02) — the info block moves
// below the compact ASCII art instead of being squeezed beside it, and needs
// its own CSS class (.line-banner-info) so it can wrap normally instead of
// inheriting .terminal's white-space: pre.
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
  | { kind: "text"; content: string; entries?: { text: string; variant: LineVariant }[] }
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
  // Optional (not required) so the 22+ existing *.test.ts files that build
  // TerminalContext object literals without it keep compiling unchanged —
  // only fastfetch.ts currently reads this (Task 3 checkpoint round 4, Plan
  // 05-02: stack the info block below the ASCII art on mobile instead of
  // squeezing it beside the art at the tiny scaled size). `=== true` checks
  // at call sites treat `undefined` the same as `false`.
  isMobile?: boolean;
}

export interface Command {
  name: string;
  description: string;
  execute(args: string[], stdin: string, ctx: TerminalContext): CommandResult;
}
