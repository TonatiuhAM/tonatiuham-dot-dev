import { describe, expect, it } from "vitest";
import { computeSwipeClose } from "./computeSwipeClose";

describe("computeSwipeClose", () => {
  it("returns true when the downward delta exceeds the default 60px threshold", () => {
    expect(computeSwipeClose(100, 200)).toBe(true);
  });

  it("returns false when the downward delta is below the default threshold", () => {
    expect(computeSwipeClose(100, 140)).toBe(false);
  });

  it("returns false when the delta exactly equals the threshold (strict >)", () => {
    expect(computeSwipeClose(100, 160)).toBe(false);
  });

  it("returns false for an upward swipe (negative delta)", () => {
    expect(computeSwipeClose(200, 100)).toBe(false);
  });

  it("respects a custom threshold argument", () => {
    expect(computeSwipeClose(100, 200, 150)).toBe(false);
  });
});
