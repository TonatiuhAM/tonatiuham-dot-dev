import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { VFS } from "../../vfs/vfs";
import type { DirNode } from "../../vfs/nodes";
import { tree } from "./tree";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

describe("tree", () => {
  it("renders a 2-level-deep fixture with exact box-drawing prefixes", () => {
    const localTree: DirNode = {
      name: "/",
      type: "dir",
      children: {
        aaa: {
          name: "aaa",
          type: "dir",
          children: {
            "leaf.md": { name: "leaf.md", type: "file", content: "leaf" },
          },
        },
        "zzz.md": { name: "zzz.md", type: "file", content: "zzz" },
      },
    };
    const ctx: TerminalContext = {
      vfs: new VFS(localTree, []),
      print: () => {},
      clear: () => {},
      history: [],
    };
    const result = tree.execute([], "", ctx);
    expect(result).toEqual({
      kind: "text",
      content: ".\n├── aaa\n│   └── leaf.md\n└── zzz.md",
    });
  });

  it("respects hidden/-a exactly like ls at every recursion level", () => {
    const ctx = makeTestContext();
    const withoutHidden = tree.execute([], "", ctx);
    expect(withoutHidden).toEqual({
      kind: "text",
      content:
        ".\n├── cmatrix\n├── development\n│   └── dotfiles.md\n└── personal\n    └── about.md",
    });

    const withHidden = tree.execute(["-a"], "", ctx);
    expect(withHidden).toEqual({
      kind: "text",
      content:
        ".\n├── .secret.txt\n├── cmatrix\n├── development\n│   └── dotfiles.md\n└── personal\n    └── about.md",
    });
  });

  it("returns a translated not-found error for a missing path", () => {
    const ctx = makeTestContext();
    const result = tree.execute(["nope"], "", ctx);
    expect(result).toEqual({
      kind: "error",
      message: "tree: nope: no existe el archivo o directorio",
    });
  });
});
