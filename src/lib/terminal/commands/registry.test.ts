import { describe, expect, it } from "vitest";
import { getAllCommands, getCommand, register } from "./registry";
import type { Command } from "./types";

function makeFakeCommand(name: string): Command {
  return {
    name,
    description: "test",
    execute: () => ({ kind: "text", content: "" }),
  };
}

describe("registry", () => {
  it("register() followed by getCommand(name) returns the exact same Command object", () => {
    const fakeCmd = makeFakeCommand("fake-cmd");
    register(fakeCmd);
    expect(getCommand("fake-cmd")).toBe(fakeCmd);
  });

  it("getCommand() for a name that was never registered returns undefined", () => {
    expect(getCommand("never-registered-command")).toBeUndefined();
  });

  it("getAllCommands() returns an array containing every previously-registered command", () => {
    const cmdA = makeFakeCommand("fake-cmd-a");
    const cmdB = makeFakeCommand("fake-cmd-b");
    register(cmdA);
    register(cmdB);
    const names = getAllCommands().map((c) => c.name);
    expect(names).toContain("fake-cmd-a");
    expect(names).toContain("fake-cmd-b");
  });

  it("registering two commands with the same name — the second register() call overwrites the first (last write wins)", () => {
    const first = makeFakeCommand("dup-cmd");
    const second = makeFakeCommand("dup-cmd");
    register(first);
    register(second);
    expect(getCommand("dup-cmd")).toBe(second);
    expect(getCommand("dup-cmd")).not.toBe(first);
  });
});
