// less — pager over raw content, never renders markdown (Especificaciones/parser.md §6.1).
// Pipe-mode (non-empty stdin) always takes precedence. Only when stdin is empty does it
// fall back to resolving a file argument via the VFS, mirroring the grep/wc dual-mode
// standalone/pipe-consumer pattern from Especificaciones/parser.md §5.
import type { Command } from "../types";
import { translateVfsError } from "./translateVfsError";

export const less: Command = {
  name: "less",
  description: "Page through piped input, raw",
  execute(args, stdin, ctx) {
    if (stdin !== "") {
      return { kind: "pager", content: stdin, filename: "(standard input)", rendered: false };
    }
    const filename = args[0];
    if (!filename) {
      return { kind: "error", message: "less: falta contenido de entrada" };
    }
    const result = ctx.vfs.cat(filename);
    if (result.ok) {
      return { kind: "pager", content: result.content!, filename, rendered: false };
    }
    const t = translateVfsError(result.error);
    const message = t.standalone ? t.message : `less: ${filename}: ${t.message}`;
    return { kind: "error", message };
  },
};
