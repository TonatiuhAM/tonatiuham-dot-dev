import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { cowsay } from "./cowsay";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

describe("cowsay", () => {
  it("returns the locked 'falta el mensaje' error when no message is given", () => {
    const ctx = makeTestContext();
    expect(cowsay.execute([], "", ctx)).toEqual({
      kind: "error",
      message: "cowsay: falta el mensaje",
    });
  });

  it("draws a message-sized speech bubble and the classic cow for a single word", () => {
    const ctx = makeTestContext();
    const result = cowsay.execute(["hi"], "", ctx);
    expect(result.kind).toBe("text");
    if (result.kind !== "text") throw new Error("expected text result");
    expect(result.content).toContain("< hi >");
    expect(result.content).toContain(` ${"_".repeat(4)}`);
    expect(result.content).toContain(` ${"-".repeat(4)}`);
    expect(result.content).toContain("^__^");
    expect(result.content).toContain("(oo)\\_______");
  });

  it("joins multiple args with a single space into one message", () => {
    const ctx = makeTestContext();
    const result = cowsay.execute(["a", "b", "c"], "", ctx);
    if (result.kind !== "text") throw new Error("expected text result");
    expect(result.content).toContain("< a b c >");
  });

  it("returns entries mapped to the banner variant (non-wrapping ASCII art)", () => {
    const ctx = makeTestContext();
    const result = cowsay.execute(["hi"], "", ctx);
    if (result.kind !== "text") throw new Error("expected text result");
    expect(result.entries).toBeDefined();
    expect(result.entries!.length).toBeGreaterThan(0);
    for (const entry of result.entries!) {
      expect(entry.variant).toBe("banner");
    }
  });
});
