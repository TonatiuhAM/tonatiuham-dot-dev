import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import type { DirNode } from "../../vfs/nodes";
import { VFS } from "../../vfs/vfs";
import { contact } from "./contact";
import type { TerminalContext } from "../types";

// makeTestVFS()'s shared fixture does not include profession/contact.md, so
// the happy path needs its own small tree that genuinely has that file.
function makeTestVFSWithContact(): VFS {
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
                  "contact.md": {
                    name: "contact.md",
                    type: "file",
                    content: "# contact\n\nemail: test@example.com",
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

describe("contact", () => {
  it("returns the content of profession/contact.md as text", () => {
    const ctx = makeTestContext(makeTestVFSWithContact());
    const result = contact.execute([], "", ctx);
    expect(result).toEqual({
      kind: "text",
      content: "# contact\n\nemail: test@example.com",
    });
  });

  it("still resolves the fixed file after cd into a subdirectory (CR-01 regression)", () => {
    // The command's path is absolute, so it must not break when cwd moves
    // away from /home/tonatiuham.
    const ctx = makeTestContext(makeTestVFSWithContact());
    const cdResult = ctx.vfs.cd("profession");
    expect(cdResult.ok).toBe(true);
    const result = contact.execute([], "", ctx);
    expect(result).toEqual({
      kind: "text",
      content: "# contact\n\nemail: test@example.com",
    });
  });

  it("returns a Spanish translateVfsError-based error when the file is missing", () => {
    // makeTestVFS()'s shared fixture has no profession/contact.md — defensive path.
    const ctx = makeTestContext();
    const result = contact.execute([], "", ctx);
    expect(result.kind).toBe("error");
    expect((result as { kind: "error"; message: string }).message).toBe(
      "contact: /home/tonatiuham/profession/contact.md: no existe el archivo o directorio",
    );
  });
});
