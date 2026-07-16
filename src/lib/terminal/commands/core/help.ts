// help — lists every registered command, grouped by section, sourced live
// from the registry so this list never drifts from what's actually
// registered (N1-01).
import type { Command } from "../types";
import { getAllCommands } from "../registry";

// Decorative panel commands get their own section — everything else
// registered is "Nivel 1". This set decides grouping only; the actual
// name/description text always comes from getAllCommands().
const PANEL_COMMANDS = new Set(["cmatrix", "tetris"]);

function byName(a: Command, b: Command): number {
  return a.name.localeCompare(b.name);
}

export const help: Command = {
  name: "help",
  description: "List available commands",
  execute(_args, _stdin, _ctx) {
    const commands = getAllCommands();
    const level1 = commands.filter((cmd) => !PANEL_COMMANDS.has(cmd.name)).sort(byName);
    const panels = commands.filter((cmd) => PANEL_COMMANDS.has(cmd.name)).sort(byName);

    const level1Lines = level1.map((cmd) => `${cmd.name} - ${cmd.description}`);
    const panelLines = panels.map((cmd) => `${cmd.name} - ${cmd.description}`);

    const content =
      "Nivel 1\n" +
      level1Lines.join("\n") +
      "\n\nPaneles\n" +
      panelLines.join("\n");

    return { kind: "text", content };
  },
};
