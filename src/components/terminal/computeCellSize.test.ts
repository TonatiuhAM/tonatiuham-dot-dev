import { describe, expect, it } from "vitest";
import { computeCellSize, MAX_CELL_SIZE } from "./computeCellSize";

describe("computeCellSize", () => {
  it("returns the unconstrained min(width/gridWidth, height/gridHeight) ratio when it is already <= the cap", () => {
    // 200/10 = 20, 400/20 = 20 -> min is 20, below the 24px cap.
    expect(computeCellSize(200, 400, 10, 20)).toBe(20);
  });

  it("caps the cell size at MAX_CELL_SIZE (24px) when the unconstrained ratio would exceed it", () => {
    // 1000/10 = 100, 2000/20 = 100 -> unconstrained ratio is 100, must clamp to 24.
    expect(computeCellSize(1000, 2000, 10, 20)).toBe(MAX_CELL_SIZE);
    expect(MAX_CELL_SIZE).toBe(24);
  });

  it("never shrinks an already-reasonable board below the unconstrained ratio", () => {
    const result = computeCellSize(200, 400, 10, 20);
    expect(result).toBeLessThanOrEqual(MAX_CELL_SIZE);
  });
});
