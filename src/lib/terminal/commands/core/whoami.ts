// whoami — always prints the fixed portfolio identity, ignoring args/stdin/ctx
// (same shape as echo.ts: a trivial fixed-string producer honoring the unified contract)
import type { Command } from "../types";

export const whoami: Command = {
  name: "whoami",
  description: "Print current user",
  execute(_args, _stdin, _ctx) {
    return { kind: "text", content: "tonatiuham" };
  },
};
