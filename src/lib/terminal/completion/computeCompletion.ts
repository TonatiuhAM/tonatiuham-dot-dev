// Pure kernel tab-completion algorithm (D-01) — zero React imports. Shared by
// the desktop physical Tab key (TerminalInput.tsx) and the future mobile Tab
// button (Plan 05-02's ChipBar), so completion behavior stays identical no
// matter which UI trigger invokes it.
import { getAllCommands } from "../commands/registry";
import type { VFS } from "../vfs/vfs";

export type CompletionResult =
  | { type: "none" }
  | { type: "unique"; completedInput: string }
  | { type: "ambiguous"; candidates: string[] };

// Position 0 (the command name) matches against the command registry;
// every other position matches against the current directory's own VFS
// entries — the two candidate pools are never mixed.
export function computeCompletion(input: string, vfs: VFS): CompletionResult {
  const parts = input.split(/\s+/);
  const isPositionZero = parts.length <= 1;
  const fragment = parts[parts.length - 1] ?? "";

  const pool = isPositionZero
    ? getAllCommands().map((command) => command.name)
    : (() => {
        const result = vfs.ls();
        return result.ok ? result.nodes.map((node) => node.name) : [];
      })();

  const matches = pool.filter((name) => name.startsWith(fragment)).sort();

  if (matches.length === 0) return { type: "none" };
  if (matches.length === 1) {
    const completedParts = [...parts];
    completedParts[completedParts.length - 1] = matches[0]!;
    return { type: "unique", completedInput: completedParts.join(" ") };
  }
  return { type: "ambiguous", candidates: matches };
}
