// Command interface — every command in core/ and fun/ implements this
import type { VFS } from "../vfs/vfs";

export interface CommandContext {
  args: string[];
  flags: Record<string, string | boolean>;
  vfs: VFS;
  print: (line: string) => void;
  clear: () => void;
}

export interface Command {
  name: string;
  description: string;
  execute(ctx: CommandContext): void | Promise<void>;
}
