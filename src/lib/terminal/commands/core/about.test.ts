import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { VFS } from "../../vfs/vfs";
import { about } from "./about";
import type { TerminalContext } from "../types";

function makeTestContext(vfs: VFS = makeTestVFS()): TerminalContext {
  return { vfs, print: () => {}, clear: () => {}, history: [] };
}

describe("about", () => {
  it("returns a rendered pager result over personal/about.md", () => {
    const ctx = makeTestContext();
    const result = about.execute([], "", ctx);
    expect(result).toEqual({
      kind: "pager",
      content: "# About\nI use Linux and Hyprland daily.\nTest content",
      filename: "about.md",
      rendered: true,
    });
  });

  it("returns a Spanish translateVfsError-based error when the file is missing", () => {
    // Local empty-tree VFS — the shared makeTestVFS() fixture already contains
    // the file, so the error path needs a tree that genuinely lacks it.
    const emptyVfs = new VFS({ name: "/", type: "dir", children: {} }, ["home", "tonatiuham"]);
    const ctx = makeTestContext(emptyVfs);
    const result = about.execute([], "", ctx);
    expect(result).toEqual({
      kind: "error",
      message: "about: /home/tonatiuham/personal/about.md: no existe el archivo o directorio",
    });
  });
});
