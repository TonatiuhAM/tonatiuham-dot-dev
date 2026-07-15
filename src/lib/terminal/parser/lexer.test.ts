import { describe, expect, it } from "vitest";
import { tokenize } from "./lexer";

describe("tokenize", () => {
  it("tokenizes a single word command (happy path)", () => {
    expect(tokenize("ls")).toEqual([
      { kind: "word", value: "ls" },
      { kind: "eof", value: "" },
    ]);
  });

  it("tokenizes empty input as just EOF", () => {
    expect(tokenize("")).toEqual([{ kind: "eof", value: "" }]);
  });

  it("groups a single-quote nested inside a double-quote span into one word (quote handling)", () => {
    const tokens = tokenize(`"it's fine"`);
    expect(tokens).toEqual([
      { kind: "word", value: "it's fine" },
      { kind: "eof", value: "" },
    ]);
  });

  it("consumes >> as a single redirect-append token via lookahead", () => {
    const kinds = tokenize("ls >> out.txt").map((t) => t.kind);
    expect(kinds).toEqual(["word", "redirect-append", "word", "eof"]);
  });

  it("tokenizes a single > as redirect-out", () => {
    const kinds = tokenize("ls > out.txt").map((t) => t.kind);
    expect(kinds).toEqual(["word", "redirect-out", "word", "eof"]);
  });

  it("does not throw on an unclosed quote — flushes buffer as a plain word", () => {
    expect(() => tokenize('"unclosed')).not.toThrow();
    const tokens = tokenize('"unclosed');
    expect(tokens).toEqual([
      { kind: "word", value: "unclosed" },
      { kind: "eof", value: "" },
    ]);
  });

  it("produces a pipe token between two words", () => {
    const kinds = tokenize("ls | cat").map((t) => t.kind);
    expect(kinds).toEqual(["word", "pipe", "word", "eof"]);
  });
});
