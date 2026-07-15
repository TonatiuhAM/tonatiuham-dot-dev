import type { Command } from "../types";

export const cat: Command = {
  name: "cat",
  description: "Print file contents",
  execute(_args, _stdin, _ctx) {
    return { kind: "error", message: "not implemented" };
  },
};
