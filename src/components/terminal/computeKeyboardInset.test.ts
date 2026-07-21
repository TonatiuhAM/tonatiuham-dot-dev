import { describe, expect, it } from "vitest";
import { computeKeyboardInset } from "./computeKeyboardInset";

describe("computeKeyboardInset", () => {
  it("returns 0 when the keyboard is closed and the viewport is unchanged", () => {
    expect(computeKeyboardInset(800, 800, 0)).toBe(0);
  });

  it("returns the keyboard height when the visualViewport shrinks with no offsetTop shift", () => {
    expect(computeKeyboardInset(800, 480, 0)).toBe(320);
  });

  it("accounts for an iOS offsetTop shift alongside a shrunk viewport (RESEARCH.md Pitfall 1)", () => {
    expect(computeKeyboardInset(800, 750, 50)).toBe(0);
  });

  it("clamps to 0 rather than going negative when the viewport measurement exceeds innerHeight", () => {
    expect(computeKeyboardInset(800, 900, 0)).toBe(0);
  });
});
