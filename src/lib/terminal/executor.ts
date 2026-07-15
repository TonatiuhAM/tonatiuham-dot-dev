// Ties the parser and registry together: parse input → look up command → execute
import { parse } from "./parser/parser";
import { getCommand } from "./commands/registry";
import type { VFS } from "./vfs/vfs";

export interface ExecutorOptions {
  vfs: VFS;
  print: (line: string) => void;
  clear: () => void;
}

export async function execute(input: string, opts: ExecutorOptions): Promise<void> {
  const parsed = parse(input);
  const command = getCommand(parsed.name);

  if (!command) {
    opts.print(`command not found: ${parsed.name}`);
    return;
  }

  await command.execute({
    args: parsed.args,
    flags: parsed.flags,
    vfs: opts.vfs,
    print: opts.print,
    clear: opts.clear,
  });
}
