import { describe, expect, it } from "vitest";
import { makeTestTree, makeTestVFS } from "../../vfs/test-helpers";
import { VFS } from "../../vfs/vfs";
import { buildEntries, ls } from "./ls";
import type { VFSNode } from "../../vfs/nodes";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

// Nerd Font Mono codepoints used by formatLsLong.ts's iconFor — expressed as
// \u escapes here (not typed literally) so the expected golden strings below
// never depend on this file's own byte encoding surviving intact.
const ICON_DIR = "";
const ICON_EXECUTABLE = "";
const ICON_MARKDOWN = "";
const ICON_FILE = "";

describe("ls", () => {
  it("lists a directory containing a single plain file in eza-style long format", () => {
    const ctx = makeTestContext();
    ctx.vfs.cd("personal");
    const result = ls.execute([], "", ctx);
    const aboutRow = `.rwxrwxr-x  tonatiuham rhcsa   52 B  Sun Dec 29 11:46:32 2024 -- ${ICON_MARKDOWN} about.md`;
    expect(result).toEqual({
      kind: "text",
      content: aboutRow,
      entries: [{ text: aboutRow, variant: "default" }],
    });
  });

  it("assigns dir/executable/default variants and sorts entries alphabetically, omitting hidden entries by default", () => {
    const ctx = makeTestContext();
    const result = ls.execute([], "", ctx);
    const cmatrixRow = `.rwxrwxr-x  tonatiuham rhcsa   170.8 KB  Wed Jun 18 13:00:48 2025 -- ${ICON_EXECUTABLE} cmatrix`;
    const developmentRow = `drwxrwxr-x  tonatiuham rhcsa   3.7 KB  Fri Oct 04 15:25:40 2024 -- ${ICON_DIR} development`;
    const personalRow = `drwxrwxr-x  tonatiuham rhcsa   160 B  Wed Jan 29 04:51:46 2025 -- ${ICON_DIR} personal`;
    expect(result).toEqual({
      kind: "text",
      content: [cmatrixRow, developmentRow, personalRow].join("\n"),
      entries: [
        { text: cmatrixRow, variant: "executable" },
        { text: developmentRow, variant: "dir" },
        { text: personalRow, variant: "dir" },
      ],
    });
  });

  it("includes hidden entries in the same long format when -a is passed", () => {
    const ctx = makeTestContext();
    const result = ls.execute(["-a"], "", ctx);
    const secretRow = `.rwxrwxr-x  tonatiuham rhcsa   3 B  Tue Jul 09 08:55:19 2024 -- ${ICON_FILE} .secret.txt`;
    const cmatrixRow = `.rwxrwxr-x  tonatiuham rhcsa   170.8 KB  Wed Jun 18 13:00:48 2025 -- ${ICON_EXECUTABLE} cmatrix`;
    const developmentRow = `drwxrwxr-x  tonatiuham rhcsa   3.7 KB  Fri Oct 04 15:25:40 2024 -- ${ICON_DIR} development`;
    const personalRow = `drwxrwxr-x  tonatiuham rhcsa   160 B  Wed Jan 29 04:51:46 2025 -- ${ICON_DIR} personal`;
    expect(result).toEqual({
      kind: "text",
      content: [secretRow, cmatrixRow, developmentRow, personalRow].join("\n"),
      entries: [
        { text: secretRow, variant: "default" },
        { text: cmatrixRow, variant: "executable" },
        { text: developmentRow, variant: "dir" },
        { text: personalRow, variant: "dir" },
      ],
    });
  });

  it("buildEntries hides hidden DIRECTORIES too, not just files (WR-05 regression)", () => {
    // The spec's hidden trap entry (/home/.secret-files/) is a directory —
    // the hidden filter must be type-agnostic. buildEntries is tree.ts's
    // short bare-name contract, untouched by the long-format rewrite.
    const nodes: VFSNode[] = [
      { name: ".secret-files", type: "dir", children: {}, hidden: true },
      { name: "visible.md", type: "file", content: "x" },
    ];
    expect(buildEntries(nodes, false)).toEqual([{ text: "visible.md", variant: "default" }]);
    expect(buildEntries(nodes, true)).toEqual([
      { text: ".secret-files", variant: "dir" },
      { text: "visible.md", variant: "default" },
    ]);
  });

  it("produces the identical long-format row for the same directory reached via a relative arg vs a prior cd (canonical-path stability, D-02)", () => {
    const cdCtx = makeTestContext();
    cdCtx.vfs.cd("personal");
    const viaCd = ls.execute([], "", cdCtx);

    const freshCtx = makeTestContext();
    const viaRelativeArg = ls.execute(["personal"], "", freshCtx);

    if (viaCd.kind !== "text" || viaRelativeArg.kind !== "text") {
      throw new Error("expected both ls invocations to succeed");
    }
    expect(viaCd.content).toBe(viaRelativeArg.content);
  });

  it("produces identical output across two consecutive calls on the same context (determinism, no current-time/random leak)", () => {
    const ctx = makeTestContext();
    const first = ls.execute([], "", ctx);
    const second = ls.execute([], "", ctx);
    expect(first).toEqual(second);
  });

  it("prepends the directory's listingMessage before the listing when set (EGG-07)", () => {
    const tree = makeTestTree();
    const home = tree.children["home"];
    if (home?.type !== "dir") throw new Error("fixture broken");
    home.children["area51"] = {
      name: "area51",
      type: "dir",
      listingMessage: "¿Sigues aquí?",
      children: {
        "warning.txt": { name: "warning.txt", type: "file", content: "x" },
      },
    };
    const vfs = new VFS(tree, ["home", "area51"]);
    const ctx: TerminalContext = { vfs, print: () => {}, clear: () => {}, history: [] };
    const result = ls.execute([], "", ctx);
    if (result.kind !== "text") throw new Error("expected text result");
    expect(result.entries?.[0]).toEqual({ text: "¿Sigues aquí?", variant: "default" });
    expect(result.content.startsWith("¿Sigues aquí?\n")).toBe(true);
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
