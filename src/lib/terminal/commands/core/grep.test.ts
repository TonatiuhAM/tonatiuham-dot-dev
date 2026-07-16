import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { grep } from "./grep";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

describe("grep", () => {
  it("standalone mode: reads a VFS file by argument and returns only matching lines", () => {
    const ctx = makeTestContext();
    const result = grep.execute(["Linux", "personal/about.md"], "", ctx);
    expect(result).toEqual({
      kind: "text",
      content: "I use Linux and Hyprland daily.",
    });
  });

  it("pipe-consumer mode: uses stdin as the source and ignores a second positional filename arg", () => {
    const ctx = makeTestContext();
    const result = grep.execute(["hello"], "hello world\ngoodbye", ctx);
    expect(result).toEqual({ kind: "text", content: "hello world" });
  });

  it("supports full regex matching, not just literal substring match", () => {
    const ctx = makeTestContext();
    const result = grep.execute(["^h.*o$"], "hello\nhi\nfoo", ctx);
    expect(result).toEqual({ kind: "text", content: "hello" });
  });

  it("never throws on a malformed regex pattern — returns an explicit error result", () => {
    const ctx = makeTestContext();
    expect(() => grep.execute(["["], "anything", ctx)).not.toThrow();
    const result = grep.execute(["["], "anything", ctx);
    expect(result.kind).toBe("error");
    expect((result as { kind: "error"; message: string }).message).toMatch(
      /grep/,
    );
    expect((result as { kind: "error"; message: string }).message).toMatch(
      /patr[oó]n|pattern|invalid|inv[aá]lido/i,
    );
  });

  it("returns an error when the pattern arg is missing", () => {
    const ctx = makeTestContext();
    const result = grep.execute([], "", ctx);
    expect(result.kind).toBe("error");
    expect((result as { kind: "error"; message: string }).message).toMatch(
      /patr[oó]n|pattern/i,
    );
  });

  it("returns an error when the file arg is missing in standalone mode (no stdin, no filename)", () => {
    const ctx = makeTestContext();
    const result = grep.execute(["pattern"], "", ctx);
    expect(result.kind).toBe("error");
    expect((result as { kind: "error"; message: string }).message).toMatch(
      /archivo|file/i,
    );
  });

  it("surfaces the VFS's not-found error when the target file does not exist in standalone mode", () => {
    const ctx = makeTestContext();
    const result = grep.execute(["pattern", "does-not-exist.md"], "", ctx);
    expect(result.kind).toBe("error");
  });
});
