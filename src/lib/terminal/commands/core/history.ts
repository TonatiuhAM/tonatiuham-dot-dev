import type { Command } from "../types";

// Locked empty-state copy from 03-UI-SPEC.md's Copywriting Contract — do not
// paraphrase or translate; commandResultToLines renders this content verbatim.
const EMPTY_HISTORY_MESSAGE = "Aún no has ejecutado ningún comando.";

export const history: Command = {
  name: "history",
  description: "Show the session's submitted command log",
  execute(_args, _stdin, ctx) {
    if (ctx.history.length === 0) {
      return { kind: "text", content: EMPTY_HISTORY_MESSAGE };
    }
    const content = ctx.history.map((cmd, i) => `${i + 1}  ${cmd}`).join("\n");
    return { kind: "text", content };
  },
};
