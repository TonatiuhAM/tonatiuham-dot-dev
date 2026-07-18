import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import type { DirNode } from "../../vfs/nodes";
import { VFS } from "../../vfs/vfs";
import { projects } from "./projects";
import type { TerminalContext } from "../types";

function makeTestContext(vfs: VFS = makeTestVFS()): TerminalContext {
  return { vfs, print: () => {}, clear: () => {}, history: [] };
}

describe("projects", () => {
  it("aggregates every development/ file into one rendered pager result", () => {
    const ctx = makeTestContext();
    const result = projects.execute([], "", ctx);
    expect(result.kind).toBe("pager");
    const pager = result as { kind: "pager"; content: string; filename: string; rendered: boolean };
    expect(pager.content).toContain("## dotfiles.md");
    expect(pager.content).toContain("dotfiles project notes");
    expect(pager.filename).toBe("projects");
    expect(pager.rendered).toBe(true);
  });

  it("returns the exact Spanish empty-state message when development/ has no files", () => {
    const tree: DirNode = {
      name: "/",
      type: "dir",
      children: {
        home: {
          name: "home",
          type: "dir",
          children: {
            tonatiuham: {
              name: "tonatiuham",
              type: "dir",
              children: {
                development: { name: "development", type: "dir", children: {} },
              },
            },
          },
        },
      },
    };
    const ctx = makeTestContext(new VFS(tree, ["home", "tonatiuham"]));
    const result = projects.execute([], "", ctx);
    expect(result).toEqual({
      kind: "pager",
      content: "No hay proyectos para mostrar todavía.",
      filename: "projects",
      rendered: true,
    });
  });
});
