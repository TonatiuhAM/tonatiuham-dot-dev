// projects — aggregates every file in /home/tonatiuham/development into a
// single rendered pager result, one `## {filename}` section per file joined
// by horizontal rules (Especificaciones/parser.md §6, D-07). `filename:
// "projects"` is a synthetic label, not a real VFS path.
import type { Command } from "../types";
import { translateVfsError } from "./translateVfsError";

const DEV_DIR = "/home/tonatiuham/development";

export const projects: Command = {
  name: "projects",
  description: "Show development projects in a pager",
  execute(_args, _stdin, ctx) {
    const listing = ctx.vfs.ls(DEV_DIR);
    if (!listing.ok) {
      const { message, standalone } = translateVfsError(listing.error);
      return {
        kind: "error",
        message: standalone ? message : `projects: ${DEV_DIR}: ${message}`,
      };
    }

    const files = listing.nodes
      .filter((n) => n.type === "file")
      .sort((a, b) => a.name.localeCompare(b.name));

    if (files.length === 0) {
      return {
        kind: "pager",
        content: "No hay proyectos para mostrar todavía.",
        filename: "projects",
        rendered: true,
      };
    }

    const sections = files.map((file) => {
      const catResult = ctx.vfs.cat(`${DEV_DIR}/${file.name}`);
      const body = catResult.ok && catResult.content !== undefined ? catResult.content : "";
      return `## ${file.name}\n\n${body}`;
    });

    return {
      kind: "pager",
      content: sections.join("\n\n---\n\n"),
      filename: "projects",
      rendered: true,
    };
  },
};
