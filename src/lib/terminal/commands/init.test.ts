import { describe, expect, it } from "vitest";
import "./init";
import { getAllCommands } from "./registry";

describe("init", () => {
  it("registers exactly the full Level 1 + panel command catalog by name", () => {
    const names = getAllCommands()
      .map((c) => c.name)
      .sort();

    expect(names).toEqual([
      "about",
      "cat",
      "cd",
      "clear",
      "cmatrix",
      "contact",
      "cowsay",
      "cv",
      "download-cv",
      "echo",
      "fastfetch",
      "grep",
      "help",
      "history",
      "less",
      "ls",
      "man",
      "music",
      "projects",
      "pwd",
      "sl",
      "sudo",
      "tetris",
      "tree",
      "wc",
      "whoami",
    ]);
  });
});
