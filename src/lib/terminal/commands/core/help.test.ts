import "../../commands/init";
import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { help } from "./help";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

describe("help", () => {
  it("lists a real registered command's name - description line, sourced from the live registry", () => {
    const ctx = makeTestContext();
    const result = help.execute([], "", ctx);
    expect(result.kind).toBe("text");
    const content = (result as { kind: "text"; content: string }).content;
    expect(content).toContain("Nivel 1");
    expect(content).toContain("Paneles");
    expect(content).toContain("cat - Print file contents");
  });

  it("puts cmatrix/tetris under Paneles, not Nivel 1", () => {
    const ctx = makeTestContext();
    const result = help.execute([], "", ctx);
    const content = (result as { kind: "text"; content: string }).content;
    const [nivel1Section, panelesSection] = content.split("Paneles");
    expect(panelesSection).toContain("cmatrix");
    expect(panelesSection).toContain("tetris");
    expect(nivel1Section).not.toContain("cmatrix");
    expect(nivel1Section).not.toContain("tetris");
  });
});
