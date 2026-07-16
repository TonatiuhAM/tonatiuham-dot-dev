// wc — counts lines/words/chars, reading from stdin when piped or a VFS file when
// standalone (mirrors grep.ts's stdin-priority-over-args pattern exactly)
import type { Command } from "../types";
import { translateVfsError } from "./translateVfsError";

// Module-private: pure line/word/char counter, shared by both source modes.
function countText(source: string): { lines: number; words: number; chars: number } {
  // POSIX wc counts newline CHARACTERS, not newline-separated segments —
  // split("\n").length reports one extra line for every newline-terminated
  // file, and every file under src/content/vfs/ is newline-terminated
  // (WR-07). The +1 for a non-terminated final line keeps the friendlier
  // convention of counting a trailing partial line.
  const lines =
    (source.match(/\n/g) ?? []).length + (source === "" || source.endsWith("\n") ? 0 : 1);
  const words = source.trim() === "" ? 0 : source.trim().split(/\s+/).length;
  const chars = source.length;
  return { lines, words, chars };
}

export const wc: Command = {
  name: "wc",
  description: "Count lines, words, and characters",
  execute(args, stdin, ctx) {
    const [filename] = args;

    let source: string;
    if (stdin !== "") {
      source = stdin;
    } else {
      if (!filename) {
        return { kind: "error", message: "wc: falta el archivo" };
      }
      const catResult = ctx.vfs.cat(filename);
      if (!catResult.ok || catResult.content === undefined) {
        const { message, standalone } = translateVfsError(catResult.error);
        return {
          kind: "error",
          message: standalone ? message : `wc: ${filename}: ${message}`,
        };
      }
      source = catResult.content;
    }

    const { lines, words, chars } = countText(source);
    // Only append a filename suffix in standalone mode — stdin-sourced counts
    // (pipe mode) never carry a trailing filename, per Especificaciones/parser.md §5.
    const suffix = stdin === "" && filename ? ` ${filename}` : "";
    return { kind: "text", content: `${lines} ${words} ${chars}${suffix}` };
  },
};
