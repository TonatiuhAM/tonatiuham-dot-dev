// VFS also exposes this as an ExecutableNode at /home/tetris
import type { Command } from "../types";

export const tetris: Command = {
  name: "tetris",
  description: "Playable Tetris in the terminal",
  execute(_args, _stdin, _ctx) {
    return { kind: "error", message: "not implemented" };
  },
};
