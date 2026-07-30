import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { sl, TRAIN_FRAMES, TRAIN_LINES } from "./sl";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

// Counts leading space characters — used to assert the train's on-screen
// horizontal position per frame (D-06: it must visibly move left over time).
function leadingSpaces(text: string): number {
  return text.length - text.trimStart().length;
}

describe("sl", () => {
  it("returns a non-empty text result carrying a non-empty frames array", () => {
    const ctx = makeTestContext();
    const result = sl.execute([], "", ctx);
    expect(result.kind).toBe("text");
    if (result.kind !== "text") throw new Error("expected text result");
    expect(result.content.length).toBeGreaterThan(0);
    expect(result.frames).toBeDefined();
    expect(result.frames!.length).toBeGreaterThan(0);
  });

  it("has at least 5 frames — successive timed appends, not one static block", () => {
    expect(TRAIN_FRAMES.length).toBeGreaterThanOrEqual(5);
  });

  it("every frame has exactly TRAIN_LINES.length entries, all variant 'banner'", () => {
    for (const frame of TRAIN_FRAMES) {
      expect(frame).toHaveLength(TRAIN_LINES.length);
      for (const entry of frame) {
        expect(entry.variant).toBe("banner");
      }
    }
  });

  it("keeps the same number of lines across every frame (shape doesn't change)", () => {
    const lineCounts = new Set(TRAIN_FRAMES.map((frame) => frame.length));
    expect(lineCounts.size).toBe(1);
  });

  it("moves the train from off-screen-right (frame 0) to the left margin (last frame)", () => {
    const first = leadingSpaces(TRAIN_FRAMES[0][0].text);
    const last = leadingSpaces(TRAIN_FRAMES[TRAIN_FRAMES.length - 1][0].text);
    expect(first).toBeGreaterThan(last);
    expect(last).toBe(0);
  });

  it("strictly decreases leading whitespace of the first line frame over frame", () => {
    for (let i = 1; i < TRAIN_FRAMES.length; i++) {
      const prev = leadingSpaces(TRAIN_FRAMES[i - 1][0].text);
      const curr = leadingSpaces(TRAIN_FRAMES[i][0].text);
      expect(curr).toBeLessThan(prev);
    }
  });

  it("uses the final frame's train position as the plain-text content fallback", () => {
    const ctx = makeTestContext();
    const result = sl.execute([], "", ctx);
    if (result.kind !== "text") throw new Error("expected text result");
    const expectedContent = TRAIN_FRAMES[TRAIN_FRAMES.length - 1].map((l) => l.text).join("\n");
    expect(result.content).toBe(expectedContent);
  });
});
