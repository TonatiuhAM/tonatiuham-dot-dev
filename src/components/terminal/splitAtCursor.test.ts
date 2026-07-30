import { describe, expect, it } from "vitest";
import { splitAtCursor } from "./splitAtCursor";

describe("splitAtCursor", () => {
  it("splits mid-string at the given cursor position, overlaying the character at the caret", () => {
    expect(splitAtCursor("hello", 2)).toEqual({ before: "he", atChar: "l", after: "lo" });
  });

  it("overlays the first character when cursorPos is 0 (cursor at start)", () => {
    expect(splitAtCursor("hello", 0)).toEqual({ before: "", atChar: "h", after: "ello" });
  });

  it("overlays a trailing space when cursorPos is value.length (cursor at end)", () => {
    expect(splitAtCursor("hello", 5)).toEqual({ before: "hello", atChar: " ", after: "" });
  });

  it("clamps a cursorPos greater than value.length to the end, overlaying a trailing space", () => {
    expect(splitAtCursor("hello", 99)).toEqual({ before: "hello", atChar: " ", after: "" });
  });

  it("clamps a negative cursorPos to 0, overlaying the first character", () => {
    expect(splitAtCursor("hello", -3)).toEqual({ before: "", atChar: "h", after: "ello" });
  });
});
