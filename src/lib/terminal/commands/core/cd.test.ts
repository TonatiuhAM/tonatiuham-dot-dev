import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { cd } from "./cd";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

describe("cd", () => {
  it("navigates into an existing relative directory, producing no visible output", () => {
    const ctx = makeTestContext();
    const result = cd.execute(["personal"], "", ctx);
    expect(result).toEqual({ kind: "text", content: "" });
    expect(ctx.vfs.cwd).toBe("/home/tonatiuham/personal");
  });

  it("navigates to /home/tonatiuham when called with no argument (STATE.md Q4)", () => {
    const ctx = makeTestContext();
    cd.execute(["personal"], "", ctx);
    const result = cd.execute([], "", ctx);
    expect(result).toEqual({ kind: "text", content: "" });
    expect(ctx.vfs.cwd).toBe("/home/tonatiuham");
  });

  it("returns a translated not-found error and leaves cwd unchanged for a missing directory", () => {
    const ctx = makeTestContext();
    const before = ctx.vfs.cwd;
    const result = cd.execute(["nope"], "", ctx);
    expect(result).toEqual({
      kind: "error",
      message: "cd: nope: no existe el archivo o directorio",
    });
    expect(ctx.vfs.cwd).toBe(before);
  });
});
