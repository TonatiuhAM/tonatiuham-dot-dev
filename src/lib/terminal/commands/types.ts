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
  //
  // WR-02 (05-REVIEW.md): this is a known, deliberately accepted crack in
  // the kernel's "zero UI/device dependency" guarantee (CLAUDE.md's
  // "Separación de capas" constraint) — flagged, considered, and kept as-is
  // rather than silently left. Why a clean removal wasn't done here: the
  // desktop and mobile outputs aren't just styled differently, they're
  // STRUCTURALLY different data — desktop composes art+info into single
  // pre-padded strings per row (composeSideBySide), while mobile keeps them
  // as two separate blocks of lines (art then info) so theme.css can wrap
  // the info block as normal prose instead of squeezing it into the tiny
  // scaled-down art. A pure-CSS/rendering-layer fix would require restructuring
  // TerminalOutput/OutputLine to group and lay out a contiguous run of
  // "banner"/"banner-info" lines from a flat, per-line scrollback list —
  // a real component/DOM redesign, not a local change — and this exact
  // mobile-vs-desktop split was arrived at after 4 rounds of human visual
  // sign-off (see fastfetch.ts's own comments), so redoing the DOM structure
  // here risks silently regressing already-approved behavior. Given WR-02 is
  // a warning (not correctness-breaking) and `isMobile` is already the ONLY
  // device-aware field on this shared contract, scoped to exactly one
  // command, the pragmatic call for this fix pass was to document the
  // tension rather than force a layout redesign under a fix-session's
  // time/risk budget. Revisit if fastfetch's mobile/desktop layouts are
  // reworked for other reasons.
  isMobile?: boolean;
}

export interface Command {
  name: string;
  description: string;
  execute(args: string[], stdin: string, ctx: TerminalContext): CommandResult;
}
