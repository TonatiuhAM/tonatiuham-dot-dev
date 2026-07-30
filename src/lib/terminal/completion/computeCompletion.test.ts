import "../commands/init";
import { describe, expect, it } from "vitest";
import { makeTestVFS } from "../vfs/test-helpers";
import { getAllCommands } from "../commands/registry";
import { computeCompletion } from "./computeCompletion";

describe("computeCompletion", () => {
  it("returns a unique completion at position 0 when only one command matches the fragment", () => {
    const vfs = makeTestVFS();
    expect(computeCompletion("cl", vfs)).toEqual({ type: "unique", completedInput: "clear" });
  });

  it("returns a sorted ambiguous candidate list at position 0 when multiple commands match", () => {
    const vfs = makeTestVFS();
    const result = computeCompletion("c", vfs);
    if (result.type !== "ambiguous") throw new Error("expected ambiguous result");
    expect(result.candidates).toEqual([...result.candidates].sort());
    expect(result.candidates).toEqual(
      expect.arrayContaining(["cat", "cd", "clear", "cmatrix"]),
    );
  });

  it("completes position-N fragments against the cwd's VFS entries, never against command names", () => {
    const vfs = makeTestVFS();
    expect(computeCompletion("cat pers", vfs)).toEqual({
      type: "unique",
      completedInput: "cat personal",
    });
  });

  it("returns none when no VFS entry in the cwd starts with the fragment", () => {
    const vfs = makeTestVFS();
    expect(computeCompletion("cat xyz", vfs)).toEqual({ type: "none" });
  });

  it("returns every registered command as ambiguous candidates for an empty fragment at position 0", () => {
    const vfs = makeTestVFS();
    const result = computeCompletion("", vfs);
    if (result.type !== "ambiguous") throw new Error("expected ambiguous result");
    expect(result.candidates.length).toBe(getAllCommands().length);
  });

  // WR-04 regression (05-REVIEW.md): a bare whitespace split would treat the
  // space inside an unterminated quote as a position boundary, splitting
  // `cat "about ` into `["cat", "\"about", ""]` and matching everything at
  // the resulting empty-fragment position instead of correctly recognizing
  // one in-progress word `about ` (with the embedded space) that matches no
  // real cwd entry ("about.md" has a dot, not a space).
  it("keeps an embedded space inside an unterminated quote as part of the same in-progress word, matching real tokenize() semantics", () => {
    const vfs = makeTestVFS();
    expect(computeCompletion('cat "about ', vfs)).toEqual({ type: "none" });
  });

  it("still completes an unterminated quoted fragment with no embedded space against cwd entries", () => {
    const vfs = makeTestVFS();
    expect(computeCompletion('cat "pers', vfs)).toEqual({
      type: "unique",
      completedInput: "cat personal",
    });
  });

  // D-03 regression (quick task 260729-r3q): a position-N fragment containing
  // "/" must resolve against the named subdirectory's own entries, regardless
  // of whether the user ever `cd`'d there — not silently fall back to
  // matching against cwd's entries.
  it("resolves a nested-subdirectory fragment against the named subdirectory, without ever cd'ing there", () => {
    const vfs = makeTestVFS();
    expect(computeCompletion("cat personal/ab", vfs)).toEqual({
      type: "unique",
      completedInput: "cat personal/about.md",
    });
  });

  it("completes a trailing-slash fragment (empty base) against the resolved subdirectory's single entry", () => {
    const vfs = makeTestVFS();
    expect(computeCompletion("cat personal/", vfs)).toEqual({
      type: "unique",
      completedInput: "cat personal/about.md",
    });
  });

  it("returns none for a nested-subdirectory fragment with no match, without falling back to cwd's entries", () => {
    const vfs = makeTestVFS();
    expect(computeCompletion("cat personal/xyz", vfs)).toEqual({ type: "none" });
  });
});
