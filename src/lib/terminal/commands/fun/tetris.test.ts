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
});
