import { describe, expect, it } from "vitest";
import type { DirNode } from "./nodes";
import { assertAccessible, getNode, mergeDir, resolvePath, VFS } from "./vfs";
import { makeTestTree, makeTestVFS } from "./test-helpers";

describe("resolvePath", () => {
  it("guards against over-'..' traversal going negative (regression guard)", () => {
    // Array.prototype.pop() on an empty array is a silent no-op in JS — over-popping
    // past the true root must land at [] (the true root), never throw.
    expect(resolvePath(["home", "tonatiuham"], "../../../../..")).toEqual([]);
  });

  it("resolves a mixed absolute/relative pipeline (D-07): stage 1 resolves an absolute segment discarding cwd, stage 2 resolves a relative segment using stage 1's literal result as its cwd", () => {
    // Stage 1: absolute path fully discards the starting cwd.
    const stage1Result = resolvePath(
      ["home", "tonatiuham", "personal"],
      "/home/tonatiuham",
    );
    expect(stage1Result).toEqual(["home", "tonatiuham"]);

    // Stage 2: relative path resolved using stage 1's actual return value as cwd —
    // '..' pops 'tonatiuham' off the inherited cwd, then 'personal' is pushed.
    const stage2Result = resolvePath(stage1Result, "../personal");
    expect(stage2Result).toEqual(["home", "personal"]);
  });

  it("resolves an absolute path, ignoring the current cwd entirely", () => {
    expect(
      resolvePath(["home", "tonatiuham"], "/home/tonatiuham/personal"),
    ).toEqual(["home", "tonatiuham", "personal"]);
  });

  it("resolves a relative path by appending to cwd", () => {
    expect(resolvePath(["home", "tonatiuham"], "personal")).toEqual([
      "home",
      "tonatiuham",
      "personal",
    ]);
  });

  it("treats single-dot segments as no-ops", () => {
    expect(resolvePath(["home"], "./tonatiuham/.")).toEqual([
      "home",
      "tonatiuham",
    ]);
  });

  it("pops one segment per '..' encountered", () => {
    expect(
      resolvePath(["home", "tonatiuham", "personal"], ".."),
    ).toEqual(["home", "tonatiuham"]);
  });
});

describe("getNode", () => {
  it("never throws when descending through a file node as if it were a directory", () => {
    const tree = makeTestTree();
    expect(() =>
      getNode(tree, ["home", "tonatiuham", "personal", "about.md", "nope"]),
    ).not.toThrow();
    expect(
      getNode(tree, ["home", "tonatiuham", "personal", "about.md", "nope"]),
    ).toBeNull();
  });

  it("returns null (not a thrown error) for a non-existent path segment", () => {
    const tree = makeTestTree();
    expect(getNode(tree, ["home", "does-not-exist"])).toBeNull();
  });

  it("returns the node at a valid path", () => {
    const tree = makeTestTree();
    const node = getNode(tree, ["home", "tonatiuham", "personal", "about.md"]);
    expect(node?.type).toBe("file");
  });
});

describe("assertAccessible", () => {
  it("rejects the restricted root node with its exact configured restrictedMessage", () => {
    const tree = makeTestTree();
    const result = assertAccessible(tree);
    expect(result).toEqual({
      ok: false,
      error:
        "Se que te mata la curiosidad, pero verdaderamente no hay NADA que ver ;)",
    });
  });

  it("rejects a null node", () => {
    expect(assertAccessible(null)).toEqual({
      ok: false,
      error: "No such file or directory",
    });
  });

  it("accepts a non-restricted directory or a file node", () => {
    const tree = makeTestTree();
    const home = getNode(tree, ["home"]);
    const result = assertAccessible(home);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.node).toBe(home);
    }
  });
});

describe("mergeDir", () => {
  it("returns the readonly directory unchanged when the overlay directory is null", () => {
    const readonlyDir: DirNode = {
      name: "personal",
      type: "dir",
      children: {
        "about.md": { name: "about.md", type: "file", content: "readonly" },
      },
    };
    expect(mergeDir(null, readonlyDir)).toBe(readonlyDir);
  });

  it("overlays children override readonly children with the same name, non-conflicting names from both layers survive", () => {
    const readonlyDir: DirNode = {
      name: "personal",
      type: "dir",
      children: {
        "about.md": { name: "about.md", type: "file", content: "readonly" },
        "music.md": { name: "music.md", type: "file", content: "playlists" },
      },
    };
    const overlayDir: DirNode = {
      name: "personal",
      type: "dir",
      children: {
        "about.md": { name: "about.md", type: "file", content: "overlay" },
        "note.txt": { name: "note.txt", type: "file", content: "new" },
      },
    };
    const merged = mergeDir(overlayDir, readonlyDir);
    expect(merged.children["about.md"]).toEqual({
      name: "about.md",
      type: "file",
      content: "overlay",
    });
    expect(merged.children["music.md"]).toEqual({
      name: "music.md",
      type: "file",
      content: "playlists",
    });
    expect(merged.children["note.txt"]).toEqual({
      name: "note.txt",
      type: "file",
      content: "new",
    });
  });
});

describe("VFS overlay isolation", () => {
  it("writes live only in the overlay, never mutating the original readonly tree reference", () => {
    const readonlyTree = makeTestTree();
    const vfs = new VFS(readonlyTree, ["home", "tonatiuham"]);

    const writeResult = vfs.write("note.txt", "hello", "overwrite");
    expect(writeResult.ok).toBe(true);

    const catResult = vfs.cat("note.txt");
    expect(catResult).toEqual({ ok: true, content: "hello" });

    // The original readonly tree object passed into the constructor must be untouched.
    const home = readonlyTree.children["home"];
    expect(home?.type).toBe("dir");
    if (home?.type !== "dir") return;
    const tonatiuham = home.children["tonatiuham"];
    expect(tonatiuham?.type).toBe("dir");
    if (tonatiuham?.type !== "dir") return;
    expect(tonatiuham.children["note.txt"]).toBeUndefined();
  });

  it("concatenates content in order across an overwrite then an append to the same path", () => {
    const vfs = makeTestVFS();
    expect(vfs.write("note.txt", "hello ", "overwrite").ok).toBe(true);
    expect(vfs.write("note.txt", "world", "append").ok).toBe(true);
    expect(vfs.cat("note.txt")).toEqual({ ok: true, content: "hello world" });
  });

  it("fails to write to a path whose parent directory does not exist in either layer, without throwing", () => {
    const vfs = makeTestVFS();
    let result: ReturnType<VFS["write"]> | undefined;
    expect(() => {
      result = vfs.write("does-not-exist/note.txt", "hello", "overwrite");
    }).not.toThrow();
    expect(result?.ok).toBe(false);
    expect(result?.error).toContain("does-not-exist/note.txt");
  });

  it("rejects writing to a path that already resolves to an existing directory, without clobbering it (regression: CR-01)", () => {
    const vfs = makeTestVFS();
    const result = vfs.write("personal", "clobbered", "overwrite");
    expect(result.ok).toBe(false);

    // The real directory must still be intact and navigable afterward.
    expect(vfs.cd("personal")).toEqual({ ok: true });
    const ls = vfs.ls();
    expect(ls.ok).toBe(true);
    if (ls.ok) {
      expect(ls.nodes.map((n) => n.name)).toContain("about.md");
    }
  });

  it("rejects writing to a top-level absolute path, preserving the restricted-root rule (regression: CR-02)", () => {
    const vfs = makeTestVFS();
    const result = vfs.write("/pwned.txt", "oops", "overwrite");
    expect(result.ok).toBe(false);
    expect(result.error).toBe(
      "Se que te mata la curiosidad, pero verdaderamente no hay NADA que ver ;)",
    );
    expect(vfs.cat("/pwned.txt").ok).toBe(false);
  });

  it("rejects __proto__/constructor/prototype path segments instead of corrupting the overlay's children object (regression: CR-03)", () => {
    const vfs = makeTestVFS();
    const result = vfs.write("personal/__proto__", "oops", "overwrite");
    expect(result.ok).toBe(false);

    // The directory listing must not be corrupted by the rejected write.
    const ls = vfs.ls("personal");
    expect(ls.ok).toBe(true);
    if (ls.ok) {
      expect(ls.nodes.map((n) => n.name)).toEqual(["about.md"]);
    }
  });
});

describe("VFS restricted root access", () => {
  it("rejects cd to the true root '/' with the configured restrictedMessage", () => {
    const vfs = makeTestVFS();
    const result = vfs.cd("/");
    expect(result).toEqual({
      ok: false,
      error:
        "Se que te mata la curiosidad, pero verdaderamente no hay NADA que ver ;)",
    });
  });

  it("rejects reaching the true root via repeated '..' traversal from a deep cwd", () => {
    const vfs = makeTestVFS();
    const result = vfs.cd("../../../../..");
    expect(result).toEqual({
      ok: false,
      error:
        "Se que te mata la curiosidad, pero verdaderamente no hay NADA que ver ;)",
    });
  });
});

describe("VFS.ls", () => {
  it("lists the merged overlay and readonly children of the current directory", () => {
    const vfs = makeTestVFS();
    vfs.cd("personal");
    vfs.write("note.txt", "hello", "overwrite");
    const result = vfs.ls();
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const names = result.nodes.map((n) => n.name).sort();
    expect(names).toEqual(["about.md", "note.txt"]);
  });
});

describe("VFS.cat", () => {
  it("returns a binary-file rejection message for a binary-type node", () => {
    const tree = makeTestTree();
    const home = tree.children["home"];
    if (home?.type !== "dir") throw new Error("fixture broken");
    const tonatiuham = home.children["tonatiuham"];
    if (tonatiuham?.type !== "dir") throw new Error("fixture broken");
    tonatiuham.children["cv_actualizado.pdf"] = {
      name: "cv_actualizado.pdf",
      type: "binary",
      downloadUrl: "/cv_actualizado.pdf",
    };
    const vfs = new VFS(tree, ["home", "tonatiuham"]);
    expect(vfs.cat("cv_actualizado.pdf")).toEqual({
      ok: false,
      error: "cat: archivo binario, usa 'download-cv' para descargarlo",
    });
  });
});

describe("VFS node structural shape", () => {
  it("produces plain, function-free, JSON-serializable nodes (VFS-08)", () => {
    const tree = makeTestTree();
    const roundTripped = JSON.parse(JSON.stringify(tree));
    expect(roundTripped).toEqual(tree);
  });
});
