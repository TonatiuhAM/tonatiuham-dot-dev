// Shared VFS test fixtures — a minimal readonly tree + a ready-to-use VFS instance for vfs.test.ts (and future command tests)
import type { DirNode } from "./nodes";
import { VFS } from "./vfs";

export function makeTestTree(): DirNode {
  return {
    name: "/",
    type: "dir",
    restricted: true,
    restrictedMessage:
      "Se que te mata la curiosidad, pero verdaderamente no hay NADA que ver ;)",
    children: {
      home: {
        name: "home",
        type: "dir",
        children: {
          tonatiuham: {
            name: "tonatiuham",
            type: "dir",
            children: {
              personal: {
                name: "personal",
                type: "dir",
                children: {
                  "about.md": {
                    name: "about.md",
                    type: "file",
                    content: "# About\nI use Linux and Hyprland daily.\nTest content",
                  },
                },
              },
              // Sibling of personal, one nested file deep — used by ls (dir/executable
              // variant + sort) and tree (multi-level box-drawing) command tests.
              development: {
                name: "development",
                type: "dir",
                children: {
                  "dotfiles.md": {
                    name: "dotfiles.md",
                    type: "file",
                    content: "dotfiles project notes",
                  },
                },
              },
              // Executable sibling — decorative VFS node, real behavior lives in the
              // command registry (Especificaciones/estructura.md rule 2).
              cmatrix: { name: "cmatrix", type: "executable", commandName: "cmatrix" },
              // Hidden sibling — placed at the tonatiuham level (not under personal)
              // so the pre-existing VFS.ls test (`cd("personal"); ls()`) keeps
              // listing exactly ["about.md", "note.txt"] unmodified.
              ".secret.txt": {
                name: ".secret.txt",
                type: "file",
                content: "shh",
                hidden: true,
              },
            },
          },
        },
      },
    },
  };
}

export function makeTestVFS(): VFS {
  return new VFS(makeTestTree(), ["home", "tonatiuham"]);
}
