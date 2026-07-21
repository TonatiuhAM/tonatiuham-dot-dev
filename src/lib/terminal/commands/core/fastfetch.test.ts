import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { composeSideBySide, fastfetch } from "./fastfetch";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

describe("fastfetch", () => {
  it("returns the locked banner ending with the exact 'Commands' line", () => {
    const ctx = makeTestContext();
    const result = fastfetch.execute([], "", ctx);
    expect(result.kind).toBe("text");
    const content = (result as { kind: "text"; content: string }).content;
    expect(content.includes("Commands: Escribe 'help' para listar comandos disponibles")).toBe(
      true,
    );
  });

  it("includes the OS and Host info lines", () => {
    const ctx = makeTestContext();
    const result = fastfetch.execute([], "", ctx);
    const content = (result as { kind: "text"; content: string }).content;
    expect(content.includes("OS: Tonatiuh Aguilar")).toBe(true);
    expect(content.includes("Host: tonatiuham.dev")).toBe(true);
  });

  it("includes the ASCII art block, not a placeholder", () => {
    const ctx = makeTestContext();
    const result = fastfetch.execute([], "", ctx);
    const content = (result as { kind: "text"; content: string }).content;
    expect(content.includes("█")).toBe(true);
  });

  it("ignores args and stdin content", () => {
    const ctx = makeTestContext();
    const result = fastfetch.execute(["ignored"], "ignored stdin", ctx);
    const content = (result as { kind: "text"; content: string }).content;
    expect(content.includes("Commands: Escribe 'help' para listar comandos disponibles")).toBe(
      true,
    );
  });

  it("places every info line on the same row as an art-column segment, not below the art block", () => {
    const ctx = makeTestContext();
    const result = fastfetch.execute([], "", ctx);
    const content = (result as { kind: "text"; content: string }).content;
    const lines = content.split("\n");
    const osLine = lines.find((l) => l.includes("OS: Tonatiuh Aguilar"));
    expect(osLine).toBeDefined();
    // Same row still carries a block-art glyph to its left — side-by-side,
    // not stacked with a blank separator line in between.
    expect(osLine).toMatch(/[█▄▀]/);
  });

  it("starts every info line at the same column, regardless of that art row's own width", () => {
    const ctx = makeTestContext();
    const result = fastfetch.execute([], "", ctx);
    const content = (result as { kind: "text"; content: string }).content;
    const lines = content.split("\n");
    const infoStartColumns = [
      "OS: Tonatiuh Aguilar",
      "Host: tonatiuham.dev",
      "Building: Certificación RHCSA",
    ].map((needle) => {
      const line = lines.find((l) => l.includes(needle));
      return line?.indexOf(needle);
    });
    expect(new Set(infoStartColumns).size).toBe(1);
  });

  // Task 3 checkpoint round 2 (Plan 05-02): the mobile banner-fit fix scales
  // .line-banner down via CSS, which only works if every composed row is
  // tagged with the "banner" variant — mirrors ls.ts's own entries pattern.
  it("returns entries with the 'banner' variant on every row, matching content line-for-line", () => {
    const ctx = makeTestContext();
    const result = fastfetch.execute([], "", ctx);
    expect(result.kind).toBe("text");
    const { content, entries } = result as {
      kind: "text";
      content: string;
      entries?: { text: string; variant: string }[];
    };
    expect(entries).toBeDefined();
    const contentLines = content.split("\n");
    expect(entries?.map((e) => e.text)).toEqual(contentLines);
    expect(entries?.every((e) => e.variant === "banner")).toBe(true);
  });
});

describe("composeSideBySide", () => {
  it("pads shorter art rows to the widest row before appending the info column", () => {
    const rows = composeSideBySide(["ab", "abcd"], ["x", "y"]);
    expect(rows[0]?.startsWith("ab  ")).toBe(true); // "ab" padded to width 4, then the gap
    expect(rows[1]?.startsWith("abcd")).toBe(true);
  });

  it("fills missing info rows with an empty string when art is longer than info", () => {
    const rows = composeSideBySide(["a", "b", "c"], ["only"]);
    expect(rows).toHaveLength(3);
    expect(rows[1]?.endsWith(" ")).toBe(true); // no info text — row ends at the gap
    expect(rows[2]?.trimEnd()).toBe("c");
  });

  it("fills missing art rows with blank padding when info is longer than art", () => {
    const rows = composeSideBySide(["a"], ["x", "y", "z"]);
    expect(rows).toHaveLength(3);
    expect(rows[1]?.trimStart()).toBe("y");
  });

  it("returns [] for two empty inputs", () => {
    expect(composeSideBySide([], [])).toEqual([]);
  });
});
