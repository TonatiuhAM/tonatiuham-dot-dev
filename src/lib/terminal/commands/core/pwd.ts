// pwd — one-line wrapper around VFS.cwd, reflecting live navigation state
import type { Command } from "../types";

export const pwd: Command = {
  name: "pwd",
  description: "Print current working directory",
  execute(_args, _stdin, ctx) {
    return { kind: "text", content: ctx.vfs.cwd };
  },
};
