import type { Command } from "../types";
import { translateVfsError } from "./translateVfsError";

export const cat: Command = {
  name: "cat",
  description: "Print file contents",
  execute(args, _stdin, ctx) {
    const filename = args[0];
    if (!filename) {
      return { kind: "error", message: "cat: falta el archivo" };
    }
    const result = ctx.vfs.cat(filename);
    if (result.ok) {
      return { kind: "text", content: result.content! };
    }
    const t = translateVfsError(result.error);
    const message = t.standalone ? t.message : `cat: ${filename}: ${t.message}`;
    return { kind: "error", message };
  },
};
