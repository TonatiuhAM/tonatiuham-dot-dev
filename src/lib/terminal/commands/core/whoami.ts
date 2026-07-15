import type { Command } from "../types";

export const whoami: Command = {
  name: "whoami",
  description: "Print current user",
  execute(_args, _stdin, _ctx) {
    return { kind: "error", message: "not implemented" };
  },
};
