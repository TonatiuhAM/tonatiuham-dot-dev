import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { ls } from "./ls";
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

  it("returns a translated not-found error for a missing path", () => {
    const ctx = makeTestContext();
    const result = ls.execute(["nope"], "", ctx);
    expect(result).toEqual({
      kind: "error",
      message: "ls: nope: no existe el archivo o directorio",
    });
  });
});
