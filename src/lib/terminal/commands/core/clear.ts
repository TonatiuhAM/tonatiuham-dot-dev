import type { Command } from "../types";

export const clear: Command = {
  name: "clear",
  description: "Clear the terminal output",
  execute(ctx) {
    ctx.clear();
  },
};
