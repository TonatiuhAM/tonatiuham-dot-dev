import { describe, expect, it } from "vitest";
import { computeCurrentLine, computeScrollPercent } from "./computePagerScroll";

describe("computeCurrentLine", () => {
  it("returns the 1-based current line for a mid-scroll position", () => {
    expect(computeCurrentLine(38.4, 40, 19.2)).toBe(3);
  });

  it("clamps to totalLines when scrollTop would overshoot past the last line", () => {
    expect(computeCurrentLine(999999, 40, 19.2)).toBe(40);
  });
});

describe("computeScrollPercent", () => {
  it("returns a rounded 0-100 percent for a mid-scroll position", () => {
    expect(computeScrollPercent(50, 200, 100)).toBe(50);
  });

  it("returns 100 when content fits entirely on screen (no scrollable overflow)", () => {
    expect(computeScrollPercent(0, 100, 100)).toBe(100);
  });
});
