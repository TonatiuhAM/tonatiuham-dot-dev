import type { Command } from "../types";

export const clear: Command = {
  name: "clear",
  description: "Clear the terminal output",
  execute(_args, _stdin, ctx) {
    ctx.clear();
    return { kind: "clear" };
  },
};
