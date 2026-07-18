import { describe, expect, it } from "vitest";
import { formatPagerStatusBar } from "./formatPagerStatusBar";

describe("formatPagerStatusBar", () => {
  it("formats filename, current line, total lines, and percent per the spec literal", () => {
    expect(formatPagerStatusBar("about.md", 12, 40, 30)).toBe(
      "about.md — línea 12/40 (30%) — q para salir",
    );
  });

  it("formats a single-line stdin source at 100%", () => {
    expect(formatPagerStatusBar("(standard input)", 1, 1, 100)).toBe(
      "(standard input) — línea 1/1 (100%) — q para salir",
    );
  });
});
