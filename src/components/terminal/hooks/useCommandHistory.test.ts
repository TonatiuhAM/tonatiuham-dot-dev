import { describe, expect, it } from "vitest";
import { computeHistoryNavigation } from "./useCommandHistory";

describe("computeHistoryNavigation", () => {
  const history = ["ls", "cd personal", "cat about.md"];

  it("first prev (cursor: null) returns the most recently submitted command", () => {
    expect(computeHistoryNavigation(history, null, "prev")).toEqual({
      cursor: 2,
      value: "cat about.md",
    });
  });

  it("repeated prev walks backward through history one entry at a time", () => {
    const first = computeHistoryNavigation(history, null, "prev");
    const second = computeHistoryNavigation(history, first.cursor, "prev");
    expect(second).toEqual({ cursor: 1, value: "cd personal" });
    const third = computeHistoryNavigation(history, second.cursor, "prev");
    expect(third).toEqual({ cursor: 0, value: "ls" });
  });

  it("prev at the oldest entry (cursor: 0) stays put — no negative, no wrap", () => {
    expect(computeHistoryNavigation(history, 0, "prev")).toEqual({
      cursor: 0,
      value: "ls",
    });
  });

  it("next from cursor 0 moves forward one entry", () => {
    expect(computeHistoryNavigation(history, 0, "next")).toEqual({
      cursor: 1,
      value: "cd personal",
    });
  });

  it("next past the newest entry (cursor: 2) lands on a blank input line", () => {
    expect(computeHistoryNavigation(history, 2, "next")).toEqual({
      cursor: null,
      value: "",
    });
  });

  it("prev against an empty history array returns cursor: null, value: undefined without throwing", () => {
    expect(() => computeHistoryNavigation([], null, "prev")).not.toThrow();
    expect(computeHistoryNavigation([], null, "prev")).toEqual({
      cursor: null,
      value: undefined,
    });
  });

  it("next against an empty history array returns cursor: null, value: undefined without throwing", () => {
    expect(() => computeHistoryNavigation([], null, "next")).not.toThrow();
    expect(computeHistoryNavigation([], null, "next")).toEqual({
      cursor: null,
      value: undefined,
    });
  });

  it("after a submit-driven reset (cursor back to null), prev recalls the NEW newest entry (WR-01 regression)", () => {
    // Simulates: user recalls "cat about.md" (cursor 2), presses Enter — the
    // submit grows history AND resets the cursor to null. The next Arrow-Up
    // must recall the just-submitted command, not a stale mid-history entry.
    const grownHistory = [...history, "cat about.md"];
    expect(computeHistoryNavigation(grownHistory, null, "prev")).toEqual({
      cursor: 3,
      value: "cat about.md",
    });
  });

  it("never mutates the history array it receives", () => {
    const original = [...history];
    computeHistoryNavigation(history, null, "prev");
    computeHistoryNavigation(history, 1, "next");
    expect(history).toEqual(original);
  });
});
