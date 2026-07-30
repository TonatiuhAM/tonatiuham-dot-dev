import type { Command } from "../types";
import { translateVfsError } from "./translateVfsError";

// Attribution links for decorative /home/ executables (D-08/D-09). Keyed by
// commandName rather than a new field on ExecutableNode — the node carries
// no behavior (Especificaciones/estructura.md rule 2), so this lookup lives
// entirely on the command side with zero VFS schema change.
const ATTRIBUTION: Record<string, string> = {
  cmatrix: "cmatrix — inspirado en https://github.com/abishekvashok/cmatrix",
  tetris: "tetris — inspirado en https://en.wikipedia.org/wiki/Tetris",
};

export const cat: Command = {
  name: "cat",
  description: "Print file contents",
  execute(args, _stdin, ctx) {
    const filename = args[0];
    if (!filename) {
      return { kind: "error", message: "cat: falta el archivo" };
    }
    const node = ctx.vfs.resolve(filename);
    if (node?.type === "executable" && ATTRIBUTION[node.commandName]) {
      return { kind: "text", content: ATTRIBUTION[node.commandName] };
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
