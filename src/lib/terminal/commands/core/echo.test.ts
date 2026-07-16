import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { echo } from "./echo";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

describe("echo", () => {
  it("returns a single arg as text content", () => {
    const ctx = makeTestContext();
    expect(echo.execute(["hello"], "", ctx)).toEqual({
      kind: "text",
      content: "hello",
    });
  });

  it("joins multiple args with a single space", () => {
    const ctx = makeTestContext();
    expect(echo.execute(["hello", "world"], "", ctx)).toEqual({
      kind: "text",
      content: "hello world",
    });
  });

  it("returns empty text content when called with no args (does not throw or return undefined)", () => {
    const ctx = makeTestContext();
    expect(echo.execute([], "", ctx)).toEqual({ kind: "text", content: "" });
  });
});
