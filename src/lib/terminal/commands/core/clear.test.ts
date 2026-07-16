import { describe, expect, it, vi } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { clear } from "./clear";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: vi.fn(),
    history: [],
  };
}

describe("clear", () => {
  it("calls ctx.clear() exactly once and returns a clear result", () => {
    const ctx = makeTestContext();
    const result = clear.execute([], "", ctx);
    expect(ctx.clear).toHaveBeenCalledTimes(1);
    expect(result).toEqual({ kind: "clear" });
  });
});
