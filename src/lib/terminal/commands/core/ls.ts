import type { Command, LineVariant } from "../types";
import type { VFSNode } from "../../vfs/nodes";
import { translateVfsError } from "./translateVfsError";
import { resolvePath } from "../../vfs/vfs";
import { formatLongEntry } from "./formatLsLong";

function variantFor(node: VFSNode): LineVariant {
  return node.type === "dir" ? "dir" : node.type === "executable" ? "executable" : "default";
}

// Shared filter+sort step for buildEntries and buildLongEntries — hidden
// entries excluded unless requested, everything else alphabetical.
// `hidden` lives on BaseNode, so the filter is type-agnostic — the spec's
// hidden trap entry (/home/.secret-files/) is a directory (WR-05).
function filterAndSortNodes(nodes: VFSNode[], showHidden: boolean): VFSNode[] {
  return nodes
    .filter((node) => showHidden || node.hidden !== true)
    .sort((a, b) => a.name.localeCompare(b.name));
}

// Shared by ls and tree: hidden-filter, alpha-sort, then map to a render entry.
// tree.ts imports this directly for its box-drawing branches — the bare
// `node.name` as `text` contract must never change (tree stays short-format).
export function buildEntries(
  nodes: VFSNode[],
  showHidden: boolean,
): { text: string; variant: LineVariant }[] {
  return filterAndSortNodes(nodes, showHidden).map((node) => ({
    text: node.name,
    variant: variantFor(node),
  }));
}

// eza-style long-format rows for `ls` (D-01..D-04) — same filter/sort as
// buildEntries, but each row is a full formatLongEntry string keyed off the
// canonical `dirPath`, not a bare name.
export function buildLongEntries(
  nodes: VFSNode[],
  showHidden: boolean,
  dirPath: string,
): { text: string; variant: LineVariant }[] {
  return filterAndSortNodes(nodes, showHidden).map((node) => ({
    text: formatLongEntry(node, dirPath),
    variant: variantFor(node),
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
    // Canonical listed-directory path — resolved via resolvePath, never the
    // raw pathArg string — so the same directory always hashes to the same
    // date/size no matter which relative/absolute argument reached it (D-02).
    const cwdSegments = ctx.vfs.cwd === "/" ? [] : ctx.vfs.cwd.slice(1).split("/");
    const dirSegments = pathArg !== undefined ? resolvePath(cwdSegments, pathArg) : cwdSegments;
    const dirPath = "/" + dirSegments.join("/");
    const entries = buildLongEntries(result.nodes, showHidden, dirPath);

    // Escalating trap-directory warning (EGG-07) — prepended ahead of the
    // listing so it always reads above the file/dir rows. Known accepted
    // limitation: resolve() checks the overlay before the readonly tree, so
    // a future touch/redirect write at the exact same path would shadow the
    // readonly DirNode.listingMessage; no write command exists yet, so this
    // isn't currently reachable.
    const targetNode = ctx.vfs.resolve(pathArg ?? ".");
    if (targetNode?.type === "dir" && targetNode.listingMessage) {
      entries.unshift({ text: targetNode.listingMessage, variant: "default" });
    }

    return { kind: "text", content: entries.map((e) => e.text).join("\n"), entries };
  },
};
