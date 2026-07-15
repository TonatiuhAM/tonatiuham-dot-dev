import type { Command } from "../types";

export const help: Command = {
  name: "help",
  description: "List available commands",
  execute(_args, _stdin, _ctx) {
    return { kind: "error", message: "not implemented" };
  },
};
