import type { Command, LineVariant } from "../types";
import type { VFSNode } from "../../vfs/nodes";
import { translateVfsError } from "./translateVfsError";

// Shared by ls and tree: hidden-filter, alpha-sort, then map to a render entry.
export function buildEntries(
  nodes: VFSNode[],
  showHidden: boolean,
): { text: string; variant: LineVariant }[] {
  return nodes
    // `hidden` lives on BaseNode, so the filter is type-agnostic — the spec's
    // hidden trap entry (/home/.secret-files/) is a directory (WR-05).
    .filter((node) => showHidden || node.hidden !== true)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((node) => ({
      text: node.name,
      variant:
        node.type === "dir" ? "dir" : node.type === "executable" ? "executable" : "default",
    }));
}

export const ls: Command = {
  name: "ls",
  description: "List directory contents",
  execute(args, _stdin, ctx) {
    const showHidden = args.includes("-a");
    const pathArg = args.find((a) => a !== "-a");
    const result = ctx.vfs.ls(pathArg);
    if (!result.ok) {
      const t = translateVfsError(result.error);
      const target = pathArg ?? ctx.vfs.cwd;
      const message = t.standalone ? t.message : `ls: ${target}: ${t.message}`;
      return { kind: "error", message };
    }
    const entries = buildEntries(result.nodes, showHidden);
    return { kind: "text", content: entries.map((e) => e.text).join("\n"), entries };
  },
};
