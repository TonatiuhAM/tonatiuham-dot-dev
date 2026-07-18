// about — pager command over the fixed personal/about.md file (N2-01).
// Rendered=true because it is invoked by name (not `less` via pipe) — the
// pager renders the markdown with formatting (Especificaciones/parser.md §6.1).
import type { Command } from "../types";
import { translateVfsError } from "./translateVfsError";

// Absolute path: named commands are syntactic sugar over a FIXED VFS file
// (Especificaciones/parser.md §8.1) — a cwd-relative path would break the
// command as soon as the user runs `cd`.
const ABOUT_PATH = "/home/tonatiuham/personal/about.md";

export const about: Command = {
  name: "about",
  description: "Show personal info and background",
  execute(_args, _stdin, ctx) {
    const result = ctx.vfs.cat(ABOUT_PATH);
    if (!result.ok || result.content === undefined) {
      const { message, standalone } = translateVfsError(result.error);
      return {
        kind: "error",
        message: standalone ? message : `about: ${ABOUT_PATH}: ${message}`,
      };
    }
    return { kind: "pager", content: result.content, filename: "about.md", rendered: true };
  },
};
