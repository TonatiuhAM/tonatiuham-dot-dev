import "../../commands/init";
import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { man } from "./man";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

const ALL_MAN_COMMANDS = [
  "cat",
  "cd",
  "ls",
  "tree",
  "whoami",
  "pwd",
  "echo",
  "grep",
  "wc",
  "help",
  "man",
  "clear",
  "fastfetch",
  "history",
  "contact",
  "music",
  "download-cv",
  "cmatrix",
  "tetris",
  "about",
  "projects",
  "cv",
  "less",
];

describe("man", () => {
  it("returns all four exact section headers for a known command", () => {
    const ctx = makeTestContext();
    const result = man.execute(["cat"], "", ctx);
    expect(result.kind).toBe("text");
    const content = (result as { kind: "text"; content: string }).content;
    expect(content).toContain("NOMBRE");
    expect(content).toContain("USO");
    expect(content).toContain("DESCRIPCIÓN");
    expect(content).toContain("EJEMPLOS");
  });

  it("returns the exact not-found message for an unknown command", () => {
    const ctx = makeTestContext();
    const result = man.execute(["does-not-exist-cmd"], "", ctx);
    expect(result).toEqual({
      kind: "text",
      content: "No hay entrada de manual para does-not-exist-cmd",
    });
  });

  it("falls through the same not-found path with an empty command name when called with no argument", () => {
    const ctx = makeTestContext();
    const result = man.execute([], "", ctx);
    expect(result).toEqual({
      kind: "text",
      content: "No hay entrada de manual para ",
    });
  });

  it("describes tetris as a self-playing/bot-driven demo, never as jugable (D-01/D-02/D-03)", () => {
    const ctx = makeTestContext();
    const result = man.execute(["tetris"], "", ctx);
    expect(result.kind).toBe("text");
    const content = (result as { kind: "text"; content: string }).content;
    expect(content.toLowerCase()).not.toContain("jugable");
  });

  it.each(ALL_MAN_COMMANDS)("has a manual page for '%s'", (name) => {
    const ctx = makeTestContext();
    const result = man.execute([name], "", ctx);
    expect(result).toEqual(
      expect.objectContaining({
        kind: "text",
        content: expect.not.stringContaining("No hay entrada de manual para"),
      }),
    );
  });
});
