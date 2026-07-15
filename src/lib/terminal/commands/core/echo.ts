// echo — prints its arguments as text, ignoring stdin and ctx (the simplest demonstration of the unified command contract)
import type { Command } from "../types";

export const echo: Command = {
  name: "echo",
  description: "Print arguments as text",
  execute(args, _stdin, _ctx) {
    return { kind: "text", content: args.join(" ") };
  },
};
