import type { Command } from "../types";
import { translateVfsError } from "./translateVfsError";

export const cd: Command = {
  name: "cd",
  description: "Change current directory",
  execute(args, _stdin, ctx) {
    const target = args[0] ?? "/home/tonatiuham";
    const result = ctx.vfs.cd(target);
    if (result.ok) {
      return { kind: "text", content: "" };
    }
    const t = translateVfsError(result.error);
    const message = t.standalone ? t.message : `cd: ${target}: ${t.message}`;
    return { kind: "error", message };
  },
};
