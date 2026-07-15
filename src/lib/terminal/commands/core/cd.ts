import type { Command } from "../types";

export const cd: Command = {
  name: "cd",
  description: "Change current directory",
  execute(_args, _stdin, _ctx) {
    return { kind: "error", message: "not implemented" };
  },
};
