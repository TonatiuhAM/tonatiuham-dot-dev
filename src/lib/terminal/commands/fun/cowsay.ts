// cowsay — classic ASCII cow with a message inside a size-fitted speech
// bubble (D-07: standard/classic cow art, not a custom variant). Follows
// cat.ts's arg-required-or-error shape: no message → locked error copy.
import type { Command } from "../types";

// The well-known default cowsay cow body, reproduced verbatim (D-07).
const COW_LINES = [
  "        \\   ^__^",
  "         \\  (oo)\\_______",
  "            (__)\\       )\\/\\",
  "                ||----w |",
  "                ||     ||",
];

export const cowsay: Command = {
  name: "cowsay",
  description: "The cow says something",
  execute(args, _stdin, _ctx) {
    if (args.length === 0) {
      // Locked copy (06-UI-SPEC.md Copywriting Contract) — house `cmd: falta
      // el X` pattern, same as cat.ts's "cat: falta el archivo".
      return { kind: "error", message: "cowsay: falta el mensaje" };
    }
    const message = args.join(" ");
    const width = message.length + 2;
    const bubbleLines = [` ${"_".repeat(width)}`, `< ${message} >`, ` ${"-".repeat(width)}`];
    const lines = [...bubbleLines, ...COW_LINES];
    return {
      kind: "text",
      content: lines.join("\n"),
      // Reuses the existing non-wrapping "banner" variant (.line-banner) —
      // matches sl.ts's pattern, no new CSS class per RESEARCH.md.
      entries: lines.map((text) => ({ text, variant: "banner" as const })),
    };
  },
};
