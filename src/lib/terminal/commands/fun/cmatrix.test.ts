import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { cmatrix } from "./cmatrix";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

describe("cmatrix", () => {
  it("returns the panel-open signal on standalone invocation", () => {
    const ctx = makeTestContext();
    expect(cmatrix.execute([], "", ctx)).toEqual({
      kind: "panel",
      panelType: "cmatrix",
    });
  });
});
