import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { buildEntries, ls } from "./ls";
import type { VFSNode } from "../../vfs/nodes";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

describe("ls", () => {
  it("lists a directory containing a single plain file with default variant", () => {
    const ctx = makeTestContext();
    ctx.vfs.cd("personal");
    const result = ls.execute([], "", ctx);
    expect(result).toEqual({
      kind: "text",
      content: "about.md",
      entries: [{ text: "about.md", variant: "default" }],
    });
  });

  it("assigns dir/executable/default variants and sorts entries alphabetically, omitting hidden entries by default", () => {
    const ctx = makeTestContext();
    const result = ls.execute([], "", ctx);
    expect(result).toEqual({
      kind: "text",
      content: "cmatrix\ndevelopment\npersonal",
      entries: [
        { text: "cmatrix", variant: "executable" },
        { text: "development", variant: "dir" },
        { text: "personal", variant: "dir" },
      ],
    });
  });

  it("includes hidden entries when -a is passed", () => {
    const ctx = makeTestContext();
    const result = ls.execute(["-a"], "", ctx);
    expect(result).toEqual({
      kind: "text",
      content: ".secret.txt\ncmatrix\ndevelopment\npersonal",
      entries: [
        { text: ".secret.txt", variant: "default" },
        { text: "cmatrix", variant: "executable" },
        { text: "development", variant: "dir" },
        { text: "personal", variant: "dir" },
      ],
    });
  });

  it("buildEntries hides hidden DIRECTORIES too, not just files (WR-05 regression)", () => {
    // The spec's hidden trap entry (/home/.secret-files/) is a directory —
    // the hidden filter must be type-agnostic.
    const nodes: VFSNode[] = [
      { name: ".secret-files", type: "dir", children: {}, hidden: true },
      { name: "visible.md", type: "file", content: "x" },
    ];
    expect(buildEntries(nodes, false)).toEqual([{ text: "visible.md", variant: "default" }]);
    expect(buildEntries(nodes, true)).toEqual([
      { text: ".secret-files", variant: "dir" },
      { text: "visible.md", variant: "default" },
    ]);
  });

  it("returns a translated not-found error for a missing path", () => {
    const ctx = makeTestContext();
    const result = ls.execute(["nope"], "", ctx);
    expect(result).toEqual({
      kind: "error",
      message: "ls: nope: no existe el archivo o directorio",
    });
  });
});
