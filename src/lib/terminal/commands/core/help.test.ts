import "../../commands/init";
import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { getAllCommands } from "../registry";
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

function runHelp(): string {
  const result = help.execute([], "", makeTestContext());
  expect(result.kind).toBe("text");
  return (result as { kind: "text"; content: string }).content;
}

describe("help", () => {
  it("renders the three curated section headers in order", () => {
    const content = runHelp();
    const systemInfo = content.indexOf("system-info");
    const information = content.indexOf("Information");
    const easterEggs = content.indexOf("Easter Eggs");
    expect(systemInfo).toBe(0);
    expect(information).toBeGreaterThan(systemInfo);
    expect(easterEggs).toBeGreaterThan(information);
  });

  it("sources name - description lines from the live registry", () => {
    const content = runHelp();
    expect(content).toContain("cat - Print file contents");
    expect(content).toContain("help - List available commands");
  });

  it("keeps the user-locked order inside system-info (help first, cd second)", () => {
    const content = runHelp();
    const [systemSection] = content.split("\n\nInformation");
    const lines = systemSection.split("\n");
    expect(lines[1]).toMatch(/^help - /);
    expect(lines[2]).toMatch(/^cd - /);
  });

  it("puts contact/download-cv/fastfetch/music under Information and cmatrix/tetris under Easter Eggs", () => {
    const content = runHelp();
    const [, rest] = content.split("\n\nInformation\n");
    const [informationSection, easterSection] = rest.split("\n\nEaster Eggs\n");
    for (const name of ["contact", "download-cv", "fastfetch", "music"]) {
      expect(informationSection).toContain(`${name} - `);
    }
    for (const name of ["cmatrix", "tetris"]) {
      expect(easterSection).toContain(`${name} - `);
    }
  });

  it("lists every registered command exactly once (nothing silently hidden)", () => {
    const content = runHelp();
    const listedNames = content
      .split("\n")
      .filter((line) => line.includes(" - "))
      .map((line) => line.split(" - ")[0]);
    const registered = getAllCommands().map((cmd) => cmd.name);
    expect(listedNames.sort()).toEqual([...registered].sort());
    expect(new Set(listedNames).size).toBe(listedNames.length);
  });
});
