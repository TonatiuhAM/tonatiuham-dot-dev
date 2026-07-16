import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { wc } from "./wc";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

describe("wc", () => {
  it("standalone mode: reads a VFS file by argument and returns exact line/word/char counts with filename", () => {
    const ctx = makeTestContext();
    const result = wc.execute(["personal/about.md"], "", ctx);
    expect(result).toEqual({
      kind: "text",
      content: "3 10 52 personal/about.md",
    });
  });

  it("pipe-consumer mode: uses stdin as the source and returns counts with no filename suffix", () => {
    const ctx = makeTestContext();
    const result = wc.execute([], "hello world\ngoodbye", ctx);
    expect(result).toEqual({ kind: "text", content: "2 3 19" });
  });

  it("counts newline-terminated input like POSIX wc — trailing newline is not an extra line (WR-07 regression)", () => {
    const ctx = makeTestContext();
    // "a\nb\n" is 2 lines to real wc (2 newline chars), not 3 segments.
    const result = wc.execute([], "a\nb\n", ctx);
    expect(result).toEqual({ kind: "text", content: "2 2 4" });
  });

  it("counts a non-terminated final line as a line (friendlier than strict POSIX)", () => {
    const ctx = makeTestContext();
    // 1 newline char + 1 trailing partial line = 2 lines.
    const result = wc.execute([], "a\nb", ctx);
    expect(result).toEqual({ kind: "text", content: "2 2 3" });
  });

  it("pipe-consumer mode: stdin wins over a simultaneously-provided filename arg", () => {
    const ctx = makeTestContext();
    const result = wc.execute(["personal/about.md"], "hello world\ngoodbye", ctx);
    expect(result).toEqual({ kind: "text", content: "2 3 19" });
  });

  it("returns an error when there is no stdin and no filename", () => {
    const ctx = makeTestContext();
    const result = wc.execute([], "", ctx);
    expect(result).toEqual({ kind: "error", message: "wc: falta el archivo" });
  });

  it("surfaces the VFS's not-found error (Spanish) when the target file does not exist in standalone mode", () => {
    const ctx = makeTestContext();
    const result = wc.execute(["does-not-exist.md"], "", ctx);
    expect(result.kind).toBe("error");
    expect((result as { kind: "error"; message: string }).message).toMatch(/wc/);
    expect((result as { kind: "error"; message: string }).message).toMatch(
      /no existe el archivo o directorio/,
    );
  });
});
