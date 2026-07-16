import { describe, expect, it } from "vitest";
import "./init";
import { getAllCommands } from "./registry";

describe("init", () => {
  it("registers exactly the full Level 1 + panel command catalog by name", () => {
    const names = getAllCommands()
      .map((c) => c.name)
      .sort();

    expect(names).toEqual([
      "cat",
      "cd",
      "clear",
      "cmatrix",
      "contact",
      "download-cv",
      "echo",
      "fastfetch",
      "grep",
      "help",
      "history",
      "ls",
      "man",
      "music",
      "pwd",
      "tetris",
      "tree",
      "wc",
      "whoami",
    ]);
  });
});
