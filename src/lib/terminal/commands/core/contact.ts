// contact — prints the fixed profession/contact.md file, no arguments taken
// (D-11: the backing file is still a TODO placeholder; the command mechanism
// itself must work regardless of content completeness).
import type { Command } from "../types";
import { translateVfsError } from "./translateVfsError";

// Absolute path: named commands are syntactic sugar over a FIXED VFS file
// (Especificaciones/parser.md §8.1) — a cwd-relative path would break the
// command as soon as the user runs `cd`.
const CONTACT_PATH = "/home/tonatiuham/profession/contact.md";

export const contact: Command = {
  name: "contact",
  description: "Show contact info",
  execute(_args, _stdin, ctx) {
    const result = ctx.vfs.cat(CONTACT_PATH);
    if (!result.ok || result.content === undefined) {
      const { message, standalone } = translateVfsError(result.error);
      return {
        kind: "error",
        message: standalone ? message : `contact: ${CONTACT_PATH}: ${message}`,
      };
    }
    return { kind: "text", content: result.content };
  },
};
