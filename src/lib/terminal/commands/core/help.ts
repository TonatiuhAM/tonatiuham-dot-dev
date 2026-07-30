// help — lists every registered command in curated sections, with the
// name/description text always sourced live from the registry so the list
// never drifts from what's actually registered (N1-01). The section map
// decides grouping and order only.
import type { Command } from "../types";
import { getAllCommands, getCommand } from "../registry";

// Section headers and per-section command order are user-locked copy — do
// not resort alphabetically. Any registered command missing from this map
// falls back to the end of the first section so it is never silently hidden.
const SECTIONS: ReadonlyArray<{ header: string; names: string[] }> = [
  {
    header: "system-info",
    names: [
      "help",
      "cd",
      "ls",
      "cat",
      "echo",
      "history",
      "grep",
      "clear",
      "pwd",
      "tree",
      "wc",
      "whoami",
      "man",
      "less",
    ],
  },
  {
    header: "Information",
    names: ["contact", "download-cv", "fastfetch", "music", "about", "projects", "cv"],
  },
  {
    header: "Easter Eggs",
    names: ["cmatrix", "tetris", "sl", "cowsay", "sudo"],
  },
];

export const help: Command = {
  name: "help",
  description: "List available commands",
  execute(_args, _stdin, _ctx) {
    const listed = new Set(SECTIONS.flatMap((section) => section.names));
    const unlisted = getAllCommands()
      .filter((cmd) => !listed.has(cmd.name))
      .map((cmd) => cmd.name)
      .sort();

    const sections = SECTIONS.map((section, i) => {
      const names = i === 0 ? [...section.names, ...unlisted] : section.names;
      const lines = names
        .map((name) => getCommand(name))
        .filter((cmd): cmd is Command => cmd !== undefined)
        .map((cmd) => `${cmd.name} - ${cmd.description}`);
      return `${section.header}\n${lines.join("\n")}`;
    });

    return { kind: "text", content: sections.join("\n\n") };
  },
};
