import type { Command } from "../types";

export const whoami: Command = {
  name: "whoami",
  description: "Print current user",
  execute(_ctx) {},
};
