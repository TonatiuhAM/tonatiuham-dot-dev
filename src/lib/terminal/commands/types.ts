// Command contract — every command in core/ and fun/ implements this
import type { VFS } from "../vfs/vfs";

// Discriminated union covering every shape a command can hand back to the
// executor/renderer. `pager`/`panel` aren't consumed until later phases, but
// the full union is defined now so those phases don't need a breaking change.
export type CommandResult =
  | { kind: "text"; content: string }
  | { kind: "pager"; content: string; filename: string; rendered: boolean }
  | { kind: "panel"; panelType: "cmatrix" | "tetris" }
  | { kind: "clear" }
  | { kind: "error"; message: string };

export interface TerminalContext {
  vfs: VFS;
  print: (line: string) => void;
  clear: () => void;
}

export interface Command {
  name: string;
  description: string;
  execute(args: string[], stdin: string, ctx: TerminalContext): CommandResult;
}
