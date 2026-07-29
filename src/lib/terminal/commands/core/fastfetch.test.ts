import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { composeSideBySide, fastfetch, ART_LINES, INFO_LINES } from "./fastfetch";
import type { TerminalContext } from "../types";

function makeTestContext(overrides: Partial<TerminalContext> = {}): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
    ...overrides,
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

  // Default/common case — no panel open, including every auto-run-at-mount
  // execution (a panel can't possibly be open yet at that moment). `entries`
  // should mirror `content`'s side-by-side layout exactly, all tagged
  // 'banner', so the rendered scrollback lines match the plain-text fallback
  // line-for-line.
  it("with no active panel, emits side-by-side entries matching `content`'s rows, all tagged 'banner'", () => {
    const ctx = makeTestContext();
    const result = fastfetch.execute([], "", ctx);
    expect(result.kind).toBe("text");
    const { entries, content } = result as {
      kind: "text";
      content: string;
      entries?: { text: string; variant: string }[];
    };
    expect(entries).toBeDefined();
    expect(entries!.every((e) => e.variant === "banner")).toBe(true);
    expect(entries!.map((e) => e.text)).toEqual(content.split("\n"));
    expect(entries!.map((e) => e.text)).toEqual(composeSideBySide(ART_LINES, INFO_LINES));
  });

  it("with hasActivePanel: false explicitly, still emits side-by-side entries (same as the default/undefined case)", () => {
    const ctx = makeTestContext({ hasActivePanel: false });
    const result = fastfetch.execute([], "", ctx);
    const { entries } = result as {
      kind: "text";
      entries?: { text: string; variant: string }[];
    };
    expect(entries!.every((e) => e.variant === "banner")).toBe(true);
    expect(entries!.map((e) => e.text)).toEqual(composeSideBySide(ART_LINES, INFO_LINES));
  });

  // A panel is open (e.g. the user manually re-typed `fastfetch` while
  // cmatrix/tetris is already showing) — the narrower split-view terminal
  // pane needs the stacked shape so the art doesn't get squeezed illegibly
  // next to the info column.
  it("with an active panel, tags every ART_LINES row as 'banner', followed by a blank 'default' row, followed by every INFO_LINES row as 'banner-info'", () => {
    const ctx = makeTestContext({ hasActivePanel: true });
    const result = fastfetch.execute([], "", ctx);
    expect(result.kind).toBe("text");
    const { entries } = result as {
      kind: "text";
      entries?: { text: string; variant: string }[];
    };
    expect(entries).toBeDefined();
    const artEntries = entries!.slice(0, ART_LINES.length);
    expect(artEntries.every((e) => e.variant === "banner")).toBe(true);
    expect(artEntries.map((e) => e.text)).toEqual(ART_LINES);

    const blankEntry = entries![ART_LINES.length];
    expect(blankEntry).toEqual({ text: "", variant: "default" });

    const infoEntries = entries!.slice(ART_LINES.length + 1);
    expect(infoEntries.every((e) => e.variant === "banner-info")).toBe(true);
    // Exactly the raw INFO_LINES strings — no art-column padding mixed in,
    // unlike the `content` side-by-side string.
    expect(infoEntries.map((e) => e.text)).toEqual(INFO_LINES);
  });

  it("keeps `content` as the composed side-by-side string regardless of `entries`' shape (stacked or side-by-side)", () => {
    const ctxNoPanel = makeTestContext();
    const contentNoPanel = (fastfetch.execute([], "", ctxNoPanel) as { content: string }).content;
    expect(contentNoPanel).toBe(composeSideBySide(ART_LINES, INFO_LINES).join("\n"));

    const ctxWithPanel = makeTestContext({ hasActivePanel: true });
    const contentWithPanel = (fastfetch.execute([], "", ctxWithPanel) as { content: string })
      .content;
    expect(contentWithPanel).toBe(composeSideBySide(ART_LINES, INFO_LINES).join("\n"));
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
