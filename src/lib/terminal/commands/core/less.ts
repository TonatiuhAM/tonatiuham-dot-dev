// less — pipe-only pager over raw stdin, never renders markdown
// (Especificaciones/parser.md §6.1). No file-argument mode: `less` must
// receive its content via a preceding pipeline stage.
import type { Command } from "../types";

export const less: Command = {
  name: "less",
  description: "Page through piped input, raw",
  execute(_args, stdin, _ctx) {
    if (stdin === "") {
      return { kind: "error", message: "less: falta contenido de entrada" };
    }
    return { kind: "pager", content: stdin, filename: "(standard input)", rendered: false };
  },
};
