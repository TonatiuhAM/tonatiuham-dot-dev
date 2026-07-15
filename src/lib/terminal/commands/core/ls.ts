import type { Command } from "../types";

export const ls: Command = {
  name: "ls",
  description: "List directory contents",
  execute(_args, _stdin, _ctx) {
    return { kind: "error", message: "not implemented" };
  },
};
