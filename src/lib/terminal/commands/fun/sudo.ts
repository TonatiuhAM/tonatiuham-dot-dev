// sudo — fixed sudoers-denial joke, ignores args/stdin entirely. Follows
// download-cv.ts's fixed-message shape; "error" kind so it renders via
// .line-error/red per 06-UI-SPEC.md's Copywriting Contract.
import type { Command } from "../types";

export const sudo: Command = {
  name: "sudo",
  description: "Run a command as another user (not really)",
  execute(_args, _stdin, _ctx) {
    // Locked verbatim, Especificaciones/diseno-general.md.
    return {
      kind: "error",
      message: "tonatiuham no está en el archivo sudoers. Este incidente será reportado.",
    };
  },
};
