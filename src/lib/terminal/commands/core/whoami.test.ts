import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { whoami } from "./whoami";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

describe("whoami", () => {
  it("returns the fixed identity text regardless of args", () => {
    const ctx = makeTestContext();
    expect(whoami.execute([], "", ctx)).toEqual({
      kind: "text",
      content: "tonatiuham",
    });
  });

  it("ignores extraneous args and stdin content", () => {
    const ctx = makeTestContext();
    expect(whoami.execute(["ignored", "args"], "ignored stdin", ctx)).toEqual({
      kind: "text",
      content: "tonatiuham",
    });
  });
});
