import { describe, expect, it } from "vitest";
import { computeCellSize } from "./computeCellSize";

describe("computeCellSize", () => {
  it("returns the unconstrained min(width/gridWidth, height/gridHeight) ratio for a small canvas", () => {
    // 200/10 = 20, 400/20 = 20 -> min is 20.
    expect(computeCellSize(200, 400, 10, 20)).toBe(20);
  });

  it("fills a large canvas uncapped, since the fixed grid dimensions mean bigger cells never hurt legibility", () => {
    // 1000/10 = 100, 2000/20 = 100 -> unconstrained ratio is 100, no cap applied.
    expect(computeCellSize(1000, 2000, 10, 20)).toBe(100);
  });
});
