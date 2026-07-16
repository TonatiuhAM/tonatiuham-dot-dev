import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { history } from "./history";
import type { TerminalContext } from "../types";

function makeTestContext(sessionHistory: readonly string[]): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: sessionHistory,
  };
}

describe("history", () => {
  it("returns a 1-indexed, two-space-separated numbered list for a 3-entry history", () => {
    const ctx = makeTestContext(["ls", "cd personal", "cat about.md"]);
    expect(history.execute([], "", ctx)).toEqual({
      kind: "text",
      content: "1  ls\n2  cd personal\n3  cat about.md",
    });
  });

  it("returns the locked empty-state message when no commands have been run", () => {
    const ctx = makeTestContext([]);
    expect(history.execute([], "", ctx)).toEqual({
      kind: "text",
      content: "Aún no has ejecutado ningún comando.",
    });
  });
});
