// Integration tests for execute() — proves CMD-03 (stdin/stdout pipeline threading),
// CMD-04 (redirect-to-overlay), and CMD-05 (cmatrix/tetris pipeline rejection) end-to-end,
// exercising ROADMAP.md's Phase 2 success criteria #4 and #5.
import "./commands/init";
import { describe, expect, it, vi } from "vitest";
import { execute } from "./executor";
import { parse } from "./parser/parser";
import { makeTestVFS } from "./vfs/test-helpers";
import { VFS } from "./vfs/vfs";
import type { DirNode } from "./vfs/nodes";
import type { TerminalContext } from "./commands/types";
import type { Pipeline } from "./parser/types";

function makeCtx(vfs: VFS = makeTestVFS()): TerminalContext {
  return { vfs, print: vi.fn(), clear: vi.fn(), history: [] };
}

function parsePipeline(input: string): Pipeline {
  const pipeline = parse(input);
  if ("kind" in pipeline) {
    throw new Error(`expected a valid pipeline, got ParseError: ${pipeline.message}`);
  }
  return pipeline;
}

// makeTestVFS()'s shared fixture has no profession/cv.md — cv-specific tests
// below need their own small tree that genuinely has that file (mirrors
// cv.test.ts's makeTestVFSWithCv helper).
function makeTestVFSWithCv(): VFS {
  const tree: DirNode = {
    name: "/",
    type: "dir",
    children: {
      home: {
        name: "home",
        type: "dir",
        children: {
          tonatiuham: {
            name: "tonatiuham",
            type: "dir",
            children: {
              profession: {
                name: "profession",
                type: "dir",
                children: {
                  "cv.md": {
                    name: "cv.md",
                    type: "file",
                    content: "# CV\nSysadmin background.",
                  },
                },
              },
            },
          },
        },
      },
    },
  };
  return new VFS(tree, ["home", "tonatiuham"]);
}

describe("execute — pipeline stdin/stdout threading (CMD-03)", () => {
  it("runs a two-command pipeline (echo hello | grep hello) synchronously end-to-end", () => {
    const pipeline = parsePipeline("echo hello | grep hello");
    const result = execute(pipeline, makeCtx());
    expect(result).toEqual({ kind: "text", content: "hello" });
  });

  it("threads stdin through the pipeline even when the final stage filters everything out", () => {
    const pipeline = parsePipeline("echo hello | grep goodbye");
    const result = execute(pipeline, makeCtx());
    expect(result).toEqual({ kind: "text", content: "" });
  });

  it("runs a single command with no pipe as the baseline case", () => {
    const pipeline = parsePipeline("echo hi");
    const result = execute(pipeline, makeCtx());
    expect(result).toEqual({ kind: "text", content: "hi" });
  });
});

describe("execute — redirect writes to the VFS overlay (CMD-04)", () => {
  it("writes stdout to the overlay via redirect and prints nothing to the screen", () => {
    const vfs = makeTestVFS();
    const pipeline = parsePipeline("echo hello > out.txt");
    const result = execute(pipeline, makeCtx(vfs));
    expect(result).toEqual({ kind: "text", content: "" });

    const catResult = vfs.cat("out.txt");
    expect(catResult).toEqual({ ok: true, content: "hello" });
  });
});

describe("execute — cmatrix/tetris rejected in any pipeline position (CMD-05, no admite pipes)", () => {
  it("rejects cmatrix in the last position of a pipeline (no admite pipes)", () => {
    // Uses `echo` (a real Phase 2 command) rather than `ls` as the producer stage —
    // `ls` is still a D-02 placeholder stub returning `not implemented` (real body
    // deferred to Phase 3), which would short-circuit the pipeline before the
    // cmatrix rejection check is ever reached.
    const pipeline = parsePipeline("echo hi | cmatrix");
    const result = execute(pipeline, makeCtx());
    expect(result).toEqual({
      kind: "error",
      message: "cmatrix: no admite pipes ni redirección",
    });
  });

  it("rejects tetris in the first position of a pipeline — regression guard against an !isLast-only implementation (no admite pipes)", () => {
    const pipeline = parsePipeline("tetris | cat");
    const result = execute(pipeline, makeCtx());
    expect(result).toEqual({
      kind: "error",
      message: "tetris: no admite pipes ni redirección",
    });
  });

  it("rejects a single-command cmatrix invocation with a redirect — regression guard against a pipeline.length>1-only implementation (no admite pipes ni redirección)", () => {
    const pipeline = parsePipeline("cmatrix > out.txt");
    const result = execute(pipeline, makeCtx());
    expect(result).toEqual({
      kind: "error",
      message: "cmatrix: no admite pipes ni redirección",
    });
  });
});

describe("execute — less rejected outside the final pipeline position or with a redirect (N2-07)", () => {
  it("rejects less when it is not the final pipeline stage", () => {
    const pipeline = parsePipeline("echo hi | less | cat");
    const result = execute(pipeline, makeCtx());
    expect(result).toEqual({
      kind: "error",
      message: "zsh: syntax error near unexpected token '|'",
    });
  });

  it("rejects less carrying a redirect even as the final stage (Pitfall-1 regression guard)", () => {
    const vfs = makeTestVFS();
    const pipeline = parsePipeline("echo hi | less > out.txt");
    const result = execute(pipeline, makeCtx(vfs));
    expect(result).toEqual({
      kind: "error",
      message: "zsh: syntax error near unexpected token '|'",
    });
    // Confirms no file was silently written to the overlay.
    expect(vfs.cat("out.txt")).toEqual({
      ok: false,
      error: "No such file or directory",
    });
  });
});

describe("execute — pager-producing commands rejected in non-final position or with a redirect (N2-07 generalized, CR-01)", () => {
  it("rejects `about > out.txt` (single-stage pipeline with a redirect) and writes no file", () => {
    const vfs = makeTestVFS();
    const pipeline = parsePipeline("about > out.txt");
    const result = execute(pipeline, makeCtx(vfs));
    expect(result).toEqual({
      kind: "error",
      message: "zsh: syntax error near unexpected token '|'",
    });
    expect(vfs.cat("out.txt")).toEqual({
      ok: false,
      error: "No such file or directory",
    });
  });

  it("rejects `about | wc` (about not the final stage) instead of letting wc run on empty stdin", () => {
    const pipeline = parsePipeline("about | wc");
    const result = execute(pipeline, makeCtx());
    expect(result).toEqual({
      kind: "error",
      message: "zsh: syntax error near unexpected token '|'",
    });
  });

  it("rejects `cv >> out.txt` (append-redirect variant, single stage) and writes no file", () => {
    const vfs = makeTestVFSWithCv();
    const pipeline = parsePipeline("cv >> out.txt");
    const result = execute(pipeline, makeCtx(vfs));
    expect(result).toEqual({
      kind: "error",
      message: "zsh: syntax error near unexpected token '|'",
    });
    expect(vfs.cat("out.txt")).toEqual({
      ok: false,
      error: "No such file or directory",
    });
  });

  it("rejects `projects | wc` (projects not the final stage)", () => {
    const pipeline = parsePipeline("projects | wc");
    const result = execute(pipeline, makeCtx());
    expect(result).toEqual({
      kind: "error",
      message: "zsh: syntax error near unexpected token '|'",
    });
  });

  it("regression guard: `about` alone as the sole final stage with no redirect still opens the pager", () => {
    const pipeline = parsePipeline("about");
    const result = execute(pipeline, makeCtx());
    expect(result).toEqual({
      kind: "pager",
      content: "# About\nI use Linux and Hyprland daily.\nTest content",
      filename: "about.md",
      rendered: true,
    });
  });
});

describe("execute — unknown command early exit", () => {
  it("stops the pipeline immediately when the first stage is not found, never running later stages", () => {
    const pipeline = parsePipeline("nonexistent | echo hi");
    const ctx = makeCtx();
    const result = execute(pipeline, ctx);
    expect(result).toEqual({
      kind: "error",
      message: "zsh: command not found: nonexistent",
    });
    expect(ctx.print).not.toHaveBeenCalled();
    expect(ctx.clear).not.toHaveBeenCalled();
  });
});

describe("execute — empty pipeline is a silent no-op (regression guard for CONCERNS.md's documented bug)", () => {
  it("returns an empty text result for empty input, never a phantom command-not-found error", () => {
    const pipeline = parsePipeline("");
    const result = execute(pipeline, makeCtx());
    expect(result).toEqual({ kind: "text", content: "" });
  });
});
