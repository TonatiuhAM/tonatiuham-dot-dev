import { describe, expect, it } from "vitest";
import { splitAtCursor } from "./splitAtCursor";

describe("splitAtCursor", () => {
  it("splits mid-string at the given cursor position", () => {
    expect(splitAtCursor("hello", 2)).toEqual({ before: "he", after: "llo" });
  });

  it("returns the whole value as `after` when cursorPos is 0 (cursor at start)", () => {
    expect(splitAtCursor("hello", 0)).toEqual({ before: "", after: "hello" });
  });

  it("returns the whole value as `before` when cursorPos is value.length (cursor at end)", () => {
    expect(splitAtCursor("hello", 5)).toEqual({ before: "hello", after: "" });
  });

  it("clamps a cursorPos greater than value.length to the end, never an out-of-bounds split", () => {
    expect(splitAtCursor("hello", 99)).toEqual({ before: "hello", after: "" });
  });

  it("clamps a negative cursorPos to 0, never a negative slice", () => {
    expect(splitAtCursor("hello", -3)).toEqual({ before: "", after: "hello" });
  });
});
