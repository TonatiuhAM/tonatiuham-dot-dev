import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { tetris } from "./tetris";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

describe("tetris", () => {
  it("returns the panel-open signal on standalone invocation", () => {
    const ctx = makeTestContext();
    expect(tetris.execute([], "", ctx)).toEqual({
      kind: "panel",
      panelType: "tetris",
    });
  });

  it("describes tetris as a self-playing/bot-driven demo, never as playable/jugable (D-01/D-02/D-03)", () => {
    const description = tetris.description.toLowerCase();
    expect(description).not.toContain("jugable");
    expect(description).not.toContain("playable");
  });
});
