import { describe, expect, it } from "vitest";
import { makeTestTree, makeTestVFS } from "../../vfs/test-helpers";
import { VFS } from "../../vfs/vfs";
import { cat } from "./cat";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

describe("cat", () => {
  it("returns the file content for an existing file", () => {
    const ctx = makeTestContext();
    const result = cat.execute(["personal/about.md"], "", ctx);
    expect(result).toEqual({
      kind: "text",
      content: "# About\nI use Linux and Hyprland daily.\nTest content",
    });
  });

  it("returns an error when no filename is given", () => {
    const ctx = makeTestContext();
    const result = cat.execute([], "", ctx);
    expect(result).toEqual({ kind: "error", message: "cat: falta el archivo" });
  });

  it("returns a translated not-found error for a missing file", () => {
    const ctx = makeTestContext();
    const result = cat.execute(["does-not-exist.md"], "", ctx);
    expect(result).toEqual({
      kind: "error",
      message: "cat: does-not-exist.md: no existe el archivo o directorio",
    });
  });

  it("returns the locked attribution text for cat cmatrix (D-08)", () => {
    const ctx = makeTestContext();
    const result = cat.execute(["cmatrix"], "", ctx);
    expect(result).toEqual({
      kind: "text",
      content: "cmatrix — inspirado en https://github.com/abishekvashok/cmatrix",
    });
  });

  it("returns the locked attribution text for cat tetris (D-09)", () => {
    const tree = makeTestTree();
    const home = tree.children["home"];
    if (home?.type !== "dir") throw new Error("fixture broken");
    const tonatiuham = home.children["tonatiuham"];
    if (tonatiuham?.type !== "dir") throw new Error("fixture broken");
    tonatiuham.children["tetris"] = {
      name: "tetris",
      type: "executable",
      commandName: "tetris",
    };
    const vfs = new VFS(tree, ["home", "tonatiuham"]);
    const ctx: TerminalContext = {
      vfs,
      print: () => {},
      clear: () => {},
      history: [],
    };
    const result = cat.execute(["tetris"], "", ctx);
    expect(result).toEqual({
      kind: "text",
      content: "tetris — inspirado en https://en.wikipedia.org/wiki/Tetris",
    });
  });

  it("passes through the already-Spanish binary rejection message unwrapped", () => {
    const tree = makeTestTree();
    const home = tree.children["home"];
    if (home?.type !== "dir") throw new Error("fixture broken");
    const tonatiuham = home.children["tonatiuham"];
    if (tonatiuham?.type !== "dir") throw new Error("fixture broken");
    tonatiuham.children["cv_actualizado.pdf"] = {
      name: "cv_actualizado.pdf",
      type: "binary",
      downloadUrl: "/cv_actualizado.pdf",
    };
    const vfs = new VFS(tree, ["home", "tonatiuham"]);
    const ctx: TerminalContext = {
      vfs,
      print: () => {},
      clear: () => {},
      history: [],
    };
    const result = cat.execute(["cv_actualizado.pdf"], "", ctx);
    expect(result).toEqual({
      kind: "error",
      message: "cat: archivo binario, usa 'download-cv' para descargarlo",
    });
  });
});
