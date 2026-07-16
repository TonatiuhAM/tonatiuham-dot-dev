import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { fastfetch } from "./fastfetch";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

describe("fastfetch", () => {
  it("returns the locked banner ending with the exact 'Commands' line", () => {
    const ctx = makeTestContext();
    const result = fastfetch.execute([], "", ctx);
    expect(result.kind).toBe("text");
    const content = (result as { kind: "text"; content: string }).content;
    expect(content.includes("Commands: Escribe 'help' para listar comandos disponibles")).toBe(
      true,
    );
  });

  it("includes the OS and Host info lines", () => {
    const ctx = makeTestContext();
    const result = fastfetch.execute([], "", ctx);
    const content = (result as { kind: "text"; content: string }).content;
    expect(content.includes("OS: Tonatiuh Aguilar")).toBe(true);
    expect(content.includes("Host: tonatiuham.dev")).toBe(true);
  });

  it("includes the ASCII art block, not a placeholder", () => {
    const ctx = makeTestContext();
    const result = fastfetch.execute([], "", ctx);
    const content = (result as { kind: "text"; content: string }).content;
    expect(content.includes("█")).toBe(true);
  });

  it("ignores args and stdin content", () => {
    const ctx = makeTestContext();
    const result = fastfetch.execute(["ignored"], "ignored stdin", ctx);
    const content = (result as { kind: "text"; content: string }).content;
    expect(content.includes("Commands: Escribe 'help' para listar comandos disponibles")).toBe(
      true,
    );
  });
});
