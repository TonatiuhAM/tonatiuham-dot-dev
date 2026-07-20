import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { less } from "./less";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return { vfs: makeTestVFS(), print: () => {}, clear: () => {}, history: [] };
}

describe("less", () => {
  it("returns a raw (unrendered) pager result over non-empty stdin", () => {
    const ctx = makeTestContext();
    const result = less.execute([], "some raw text", ctx);
    expect(result).toEqual({
      kind: "pager",
      content: "some raw text",
      filename: "(standard input)",
      rendered: false,
    });
  });

  it("returns an explicit Spanish error when stdin is empty", () => {
    const ctx = makeTestContext();
    const result = less.execute([], "", ctx);
    expect(result).toEqual({
      kind: "error",
      message: "less: falta contenido de entrada",
    });
  });

  it("falls back to a file argument when stdin is empty, opening the raw pager", () => {
    const ctx = makeTestContext();
    const result = less.execute(["personal/about.md"], "", ctx);
    expect(result).toEqual({
      kind: "pager",
      content: "# About\nI use Linux and Hyprland daily.\nTest content",
      filename: "personal/about.md",
      rendered: false,
    });
  });

  it("returns a translated not-found error for a missing standalone file argument", () => {
    const ctx = makeTestContext();
    const result = less.execute(["nope.md"], "", ctx);
    expect(result).toEqual({
      kind: "error",
      message: "less: nope.md: no existe el archivo o directorio",
    });
  });
});
