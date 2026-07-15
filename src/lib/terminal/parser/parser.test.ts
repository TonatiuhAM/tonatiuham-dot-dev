import { describe, expect, it } from "vitest";
import { parse } from "./parser";
import type { ParseError, Pipeline } from "./types";

function isError(result: Pipeline | ParseError): result is ParseError {
  return "kind" in result && result.kind === "error";
}

describe("parse", () => {
  it("returns an empty pipeline for empty input (regression guard for CONCERNS.md empty-input bug)", () => {
    expect(parse("")).toEqual({ commands: [] });
  });

  it("returns an empty pipeline for whitespace-only input", () => {
    expect(parse("   ")).toEqual({ commands: [] });
  });

  it("parses a single command with no args and no redirect (happy path)", () => {
    expect(parse("ls")).toEqual({ commands: [{ name: "ls", args: [] }] });
  });

  it("rejects a leading pipe as a syntax error", () => {
    const result = parse("| cat");
    expect(isError(result)).toBe(true);
  });

  it("rejects a trailing pipe as a syntax error", () => {
    const result = parse("ls |");
    expect(isError(result)).toBe(true);
  });

  it("rejects a double pipe as a syntax error", () => {
    const result = parse("ls | | cat");
    expect(isError(result)).toBe(true);
  });

  it("rejects a redirect with no target as a syntax error", () => {
    const result = parse("ls >");
    expect(isError(result)).toBe(true);
  });

  it("rejects multiple redirects on one command as a syntax error", () => {
    const result = parse("ls > a.txt > b.txt");
    expect(isError(result)).toBe(true);
  });

  it("attaches redirect only to the final command in a valid pipeline", () => {
    const result = parse("cat about.md | grep foo > out.txt");
    expect(isError(result)).toBe(false);
    if (isError(result)) return;
    expect(result.commands).toEqual([
      { name: "cat", args: ["about.md"] },
      {
        name: "grep",
        args: ["foo"],
        redirect: { type: "overwrite", target: "out.txt" },
      },
    ]);
  });

  it("rejects a redirect in a non-final pipeline stage as a syntax error", () => {
    const result = parse("cat about.md > out.txt | grep foo");
    expect(isError(result)).toBe(true);
  });

  it("produces an append-type redirect for >>", () => {
    const result = parse("ls >> out.txt");
    expect(isError(result)).toBe(false);
    if (isError(result)) return;
    expect(result.commands).toEqual([
      { name: "ls", args: [], redirect: { type: "append", target: "out.txt" } },
    ]);
  });
});
