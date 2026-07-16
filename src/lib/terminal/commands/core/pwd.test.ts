import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { pwd } from "./pwd";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

describe("pwd", () => {
  it("returns the VFS's initial cwd", () => {
    const ctx = makeTestContext();
    expect(pwd.execute([], "", ctx)).toEqual({
      kind: "text",
      content: "/home/tonatiuham",
    });
  });

  it("reflects live state after a cd call, not a hardcoded string", () => {
    const ctx = makeTestContext();
    const cdResult = ctx.vfs.cd("personal");
    expect(cdResult.ok).toBe(true);
    expect(pwd.execute([], "", ctx)).toEqual({
      kind: "text",
      content: "/home/tonatiuham/personal",
    });
  });
});
