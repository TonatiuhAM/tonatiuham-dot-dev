import { describe, expect, it } from "vitest";
import { buildTree, isHiddenName, stripSurroundingBlankLines } from "./build-tree";

describe("stripSurroundingBlankLines", () => {
  it("removes the blank-line residue rawContent() leaves after the frontmatter block", () => {
    expect(stripSurroundingBlankLines("\n\n# about\n\n<!-- TODO -->\n")).toBe(
      "# about\n\n<!-- TODO -->",
    );
  });

  it("preserves internal blank lines and content without residue", () => {
    expect(stripSurroundingBlankLines("line one\n\nline two")).toBe("line one\n\nline two");
  });
});

describe("isHiddenName", () => {
  it("marks dot-prefixed on-disk names as hidden (WR-05)", () => {
    expect(isHiddenName(".secret-files")).toBe(true);
    expect(isHiddenName(".secret.txt")).toBe(true);
  });

  it("does not mark regular names as hidden", () => {
    expect(isHiddenName("about.md")).toBe(false);
    expect(isHiddenName("personal")).toBe(false);
  });
});

describe("buildTree", () => {
  it("includes the README.md node at /home/tonatiuham/README.md with frontmatter stripped", async () => {
    const root = await buildTree();
    const home = root.children["home"];
    expect(home?.type).toBe("dir");
    if (home?.type !== "dir") return;

    const tonatiuham = home.children["tonatiuham"];
    expect(tonatiuham?.type).toBe("dir");
    if (tonatiuham?.type !== "dir") return;

    const readme = tonatiuham.children["README.md"];
    expect(readme?.type).toBe("file");
    if (readme?.type === "file") {
      expect(readme.content).toContain("tonatiuham");
      expect(readme.content).not.toContain("title:"); // frontmatter must be stripped
      expect(readme.content).not.toMatch(/^\s*\n/); // no leading blank-line residue
    }
  });

  it("guards against a silently-empty glob match (regression guard for CRITICAL-3)", async () => {
    const root = await buildTree();
    expect(root.type).toBe("dir");
    expect(Object.keys(root.children).length).toBeGreaterThan(0);
  });

  it("injects cmatrix and tetris as ExecutableNodes at /home (WR-06 regression)", async () => {
    const root = await buildTree();
    const home = root.children["home"];
    expect(home?.type).toBe("dir");
    if (home?.type !== "dir") return;

    const cmatrix = home.children["cmatrix"];
    expect(cmatrix).toEqual({ name: "cmatrix", type: "executable", commandName: "cmatrix" });

    const tetris = home.children["tetris"];
    expect(tetris).toEqual({ name: "tetris", type: "executable", commandName: "tetris" });
  });

  it("includes cv_actualizado.pdf as a BinaryNode reachable at /home/tonatiuham/profession/cv_actualizado.pdf", async () => {
    const root = await buildTree();
    const home = root.children["home"];
    expect(home?.type).toBe("dir");
    if (home?.type !== "dir") return;

    const tonatiuham = home.children["tonatiuham"];
    expect(tonatiuham?.type).toBe("dir");
    if (tonatiuham?.type !== "dir") return;

    const profession = tonatiuham.children["profession"];
    expect(profession?.type).toBe("dir");
    if (profession?.type !== "dir") return;

    const pdf = profession.children["cv_actualizado.pdf"];
    expect(pdf?.type).toBe("binary");
    if (pdf?.type === "binary") {
      expect(pdf.downloadUrl).toBe("/cv_actualizado.pdf");
    }
  });
});
