// tree — recursive box-drawing directory listing. Always walks via ctx.vfs.ls()
// (never raw .children) so the overlay-merge and accessibility gate that
// VFS.ls() applies also apply at every recursion depth, not just the top level
// (T-3-08 mitigation, Especificaciones/parser.md consistency with ls/cd/cat).
import type { Command, TerminalContext } from "../types";
import { translateVfsError } from "./translateVfsError";
import { buildEntries } from "./ls";

function renderLevel(
  ctx: TerminalContext,
  currentPath: string | undefined,
  prefix: string,
  showHidden: boolean,
): string[] {
  const result = ctx.vfs.ls(currentPath);
  if (!result.ok) return [];
  const entries = buildEntries(result.nodes, showHidden);
  const nodesByName = new Map(result.nodes.map((n) => [n.name, n]));
  const lines: string[] = [];
  entries.forEach((entry, index) => {
    const isLast = index === entries.length - 1;
    const branch = isLast ? "└── " : "├── ";
    lines.push(prefix + branch + entry.text);
    const node = nodesByName.get(entry.text);
    if (node?.type === "dir") {
      const childPath = currentPath ? `${currentPath}/${entry.text}` : entry.text;
      const childPrefix = prefix + (isLast ? "    " : "│   ");
      lines.push(...renderLevel(ctx, childPath, childPrefix, showHidden));
    }
  });
  return lines;
}

export const tree: Command = {
  name: "tree",
  description: "Recursively list directory contents as a box-drawing tree",
  execute(args, _stdin, ctx) {
    const showHidden = args.includes("-a");
    const pathArg = args.find((a) => a !== "-a");
    const rootResult = ctx.vfs.ls(pathArg);
    if (!rootResult.ok) {
      const t = translateVfsError(rootResult.error);
      const target = pathArg ?? ctx.vfs.cwd;
      const message = t.standalone ? t.message : `tree: ${target}: ${t.message}`;
      return { kind: "error", message };
    }
    const lines = renderLevel(ctx, pathArg, "", showHidden);
    return { kind: "text", content: [".", ...lines].join("\n") };
  },
};
