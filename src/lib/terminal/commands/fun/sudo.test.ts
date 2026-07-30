import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { sudo } from "./sudo";
import type { TerminalContext } from "../types";

const LOCKED_MESSAGE = "tonatiuham no está en el archivo sudoers. Este incidente será reportado.";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

describe("sudo", () => {
  it("returns the locked sudoers-denial error with no arguments", () => {
    const ctx = makeTestContext();
    expect(sudo.execute([], "", ctx)).toEqual({ kind: "error", message: LOCKED_MESSAGE });
  });

  it("returns the exact same locked error regardless of arguments", () => {
    const ctx = makeTestContext();
    expect(sudo.execute(["rm", "-rf", "/"], "", ctx)).toEqual({
      kind: "error",
      message: LOCKED_MESSAGE,
    });
  });
});
