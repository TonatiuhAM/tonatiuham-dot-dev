// VFS also exposes this as an ExecutableNode at /home/tetris
import type { Command } from "../types";

export const tetris: Command = {
  name: "tetris",
  description: "Self-playing Tetris demo (bot-driven, no input)",
  execute(_args, _stdin, _ctx) {
    return { kind: "panel", panelType: "tetris" };
  },
};
