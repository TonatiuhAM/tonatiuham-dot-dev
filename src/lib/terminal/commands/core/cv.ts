// cv — pager command over the fixed profession/cv.md file (N2-02).
// Rendered=true because it is invoked by name (not `less` via pipe) — the
// pager renders the markdown with formatting (Especificaciones/parser.md §6.1).
import type { Command } from "../types";
import { translateVfsError } from "./translateVfsError";

// Absolute path: named commands are syntactic sugar over a FIXED VFS file
// (Especificaciones/parser.md §8.1) — a cwd-relative path would break the
// command as soon as the user runs `cd`.
const CV_PATH = "/home/tonatiuham/profession/cv.md";

export const cv: Command = {
  name: "cv",
  description: "Show résumé in a pager",
  execute(_args, _stdin, ctx) {
    const result = ctx.vfs.cat(CV_PATH);
    if (!result.ok || result.content === undefined) {
      const { message, standalone } = translateVfsError(result.error);
      return {
        kind: "error",
        message: standalone ? message : `cv: ${CV_PATH}: ${message}`,
      };
    }
    return { kind: "pager", content: result.content, filename: "cv.md", rendered: true };
  },
};
