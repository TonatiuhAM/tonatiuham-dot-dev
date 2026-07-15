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
