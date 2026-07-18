import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import type { DirNode } from "../../vfs/nodes";
import { VFS } from "../../vfs/vfs";
import { cv } from "./cv";
import type { TerminalContext } from "../types";

// makeTestVFS()'s shared fixture does not include profession/cv.md, so the
// happy path needs its own small tree that genuinely has that file.
function makeTestVFSWithCv(): VFS {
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
              profession: {
                name: "profession",
                type: "dir",
                children: {
                  "cv.md": {
                    name: "cv.md",
                    type: "file",
                    content: "# CV\nSysadmin background.\nTest content",
                  },
                },
              },
            },
          },
        },
      },
    },
  };
  return new VFS(tree, ["home", "tonatiuham"]);
}

function makeTestContext(vfs: VFS = makeTestVFS()): TerminalContext {
  return { vfs, print: () => {}, clear: () => {}, history: [] };
}

describe("cv", () => {
  it("returns a rendered pager result over profession/cv.md", () => {
    const ctx = makeTestContext(makeTestVFSWithCv());
    const result = cv.execute([], "", ctx);
    expect(result).toEqual({
      kind: "pager",
      content: "# CV\nSysadmin background.\nTest content",
      filename: "cv.md",
      rendered: true,
    });
  });

  it("returns a Spanish translateVfsError-based error when the file is missing", () => {
    // The shared makeTestVFS() fixture has no profession/cv.md — defensive path.
    const ctx = makeTestContext();
    const result = cv.execute([], "", ctx);
    expect(result).toEqual({
      kind: "error",
      message: "cv: /home/tonatiuham/profession/cv.md: no existe el archivo o directorio",
    });
  });
});
