import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import type { DirNode } from "../../vfs/nodes";
import { VFS } from "../../vfs/vfs";
import { music } from "./music";
import type { TerminalContext } from "../types";

// makeTestVFS()'s shared fixture does not include personal/music.md, so the
// happy path needs its own small tree that genuinely has that file.
function makeTestVFSWithMusic(): VFS {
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
              personal: {
                name: "personal",
                type: "dir",
                children: {
                  "music.md": {
                    name: "music.md",
                    type: "file",
                    content: "# music\n\nLo-fi, synthwave, cumbia.",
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

describe("music", () => {
  it("returns the content of personal/music.md as text", () => {
    const ctx = makeTestContext(makeTestVFSWithMusic());
    const result = music.execute([], "", ctx);
    expect(result).toEqual({
      kind: "text",
      content: "# music\n\nLo-fi, synthwave, cumbia.",
    });
  });

  it("still resolves the fixed file after cd into a subdirectory (CR-01 regression)", () => {
    // The command's path is absolute, so it must not break when cwd moves
    // away from /home/tonatiuham.
    const ctx = makeTestContext(makeTestVFSWithMusic());
    const cdResult = ctx.vfs.cd("personal");
    expect(cdResult.ok).toBe(true);
    const result = music.execute([], "", ctx);
    expect(result).toEqual({
      kind: "text",
      content: "# music\n\nLo-fi, synthwave, cumbia.",
    });
  });

  it("returns a Spanish translateVfsError-based error when the file is missing", () => {
    // makeTestVFS()'s shared fixture has no personal/music.md — defensive path.
    const ctx = makeTestContext();
    const result = music.execute([], "", ctx);
    expect(result.kind).toBe("error");
    expect((result as { kind: "error"; message: string }).message).toBe(
      "music: /home/tonatiuham/personal/music.md: no existe el archivo o directorio",
    );
  });
});
