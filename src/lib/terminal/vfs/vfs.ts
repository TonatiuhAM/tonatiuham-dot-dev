// VFS class: the only public API for filesystem operations
import type { DirNode, VFSNode } from "./nodes";

// Splits `input` on `/` and walks it against `cwd`, resolving '.', '..' and
// absolute segments. Never throws — over-'..' past the root is a silent no-op
// (Array.prototype.pop() on an empty array), left for assertAccessible to reject.
export function resolvePath(cwd: string[], input: string): string[] {
  const segments = input.startsWith("/")
    ? input.split("/")
    : [...cwd, ...input.split("/")];

  const resolved: string[] = [];
  for (const part of segments) {
    if (part === "" || part === ".") continue;
    if (part === "..") resolved.pop();
    else resolved.push(part);
  }
  return resolved;
}

// Walks `root` following `path` one segment at a time. Returns null (never throws)
// as soon as a segment doesn't exist or the current node isn't a directory.
// Uses Object.hasOwn (not `in`) so inherited Object.prototype keys (`toString`,
// `constructor`, ...) never spuriously resolve as VFS nodes.
export function getNode(root: DirNode, path: string[]): VFSNode | null {
  let node: VFSNode = root;
  for (const segment of path) {
    if (node.type !== "dir" || !Object.hasOwn(node.children, segment)) return null;
    node = node.children[segment]!;
  }
  return node;
}

// Path segments that would corrupt a plain-object `children` record if used as a
// bracket-assignment key (__proto__ rewires the object's own prototype link instead
// of creating an enumerable own property; constructor/prototype are similarly special
// on the Object/Function prototype chain). Rejected outright rather than silently
// stored, since no real VFS content ever legitimately needs these names.
const UNSAFE_SEGMENTS = new Set(["__proto__", "constructor", "prototype"]);

// The single shared gate every VFS operation calls after getNode(): rejects a
// missing node, rejects the restricted root, otherwise passes the node through.
export function assertAccessible(
  node: VFSNode | null,
): { ok: true; node: VFSNode } | { ok: false; error: string } {
  if (node === null) {
    return { ok: false, error: "No such file or directory" };
  }
  if (node.type === "dir" && node.restricted) {
    return { ok: false, error: node.restrictedMessage ?? "Access denied" };
  }
  return { ok: true, node };
}

// Single-level shallow merge of a directory's overlay and readonly children —
// overlay wins on name collision. Never recurses into the whole tree.
export function mergeDir(
  overlayDir: DirNode | null,
  readonlyDir: DirNode,
): DirNode {
  if (overlayDir === null) return readonlyDir;
  return {
    ...readonlyDir,
    children: { ...readonlyDir.children, ...overlayDir.children },
  };
}

export class VFS {
  private root: DirNode;
  private overlay: DirNode = { name: "/", type: "dir", children: {} };
  private _cwd: string[];

  constructor(root: DirNode, initialCwd: string[] = ["home", "tonatiuham"]) {
    this.root = root;
    this._cwd = initialCwd;
  }

  // Display-friendly string form for UI consumption; internal logic uses the
  // string[] form (this._cwd) directly.
  get cwd(): string {
    return "/" + this._cwd.join("/");
  }

  resolve(path: string): VFSNode | null {
    const segments = resolvePath(this._cwd, path);
    return getNode(this.overlay, segments) ?? getNode(this.root, segments);
  }

  // Resolves a node for read/nav operations, split into its two lookup layers.
  // The readonly node is authoritative for accessibility (restricted/restrictedMessage
  // only ever lives on the readonly tree — the overlay's synthetic root is never
  // restricted, so checking overlay-first would silently bypass the root gate at
  // path=[] since the overlay always has *a* node there). The overlay node wins
  // for content when both exist, matching the "overlay shadows readonly" rule.
  private resolveLayered(segments: string[]): {
    access: ReturnType<typeof assertAccessible>;
    node: VFSNode | null;
  } {
    const readonlyNode = getNode(this.root, segments);
    const overlayNode = getNode(this.overlay, segments);
    const access = assertAccessible(readonlyNode ?? overlayNode);
    const node = overlayNode ?? readonlyNode;
    return { access, node };
  }

  ls(path?: string): { ok: true; nodes: VFSNode[] } | { ok: false; error: string } {
    const segments = path !== undefined ? resolvePath(this._cwd, path) : this._cwd;
    const readonlyNode = getNode(this.root, segments);
    const overlayNode = getNode(this.overlay, segments);
    if (readonlyNode === null && overlayNode === null) {
      return { ok: false, error: "No such file or directory" };
    }
    const access = assertAccessible(readonlyNode ?? overlayNode);
    if (!access.ok) return { ok: false, error: access.error };
    if (access.node.type !== "dir") {
      return { ok: false, error: "Not a directory" };
    }
    const merged = mergeDir(
      overlayNode && overlayNode.type === "dir" ? overlayNode : null,
      (readonlyNode && readonlyNode.type === "dir"
        ? readonlyNode
        : access.node) as DirNode,
    );
    return { ok: true, nodes: Object.values(merged.children) };
  }

  cd(path: string): { ok: boolean; error?: string } {
    const segments = resolvePath(this._cwd, path);
    const { access, node } = this.resolveLayered(segments);
    if (!access.ok) return { ok: false, error: access.error };
    if (node?.type !== "dir") {
      return { ok: false, error: "Not a directory" };
    }
    this._cwd = segments;
    return { ok: true };
  }

  cat(path: string): { ok: boolean; content?: string; error?: string } {
    const segments = resolvePath(this._cwd, path);
    const { access, node } = this.resolveLayered(segments);
    if (!access.ok) return { ok: false, error: access.error };
    if (node?.type === "binary") {
      return {
        ok: false,
        error: "cat: archivo binario, usa 'download-cv' para descargarlo",
      };
    }
    if (node?.type !== "file") {
      return { ok: false, error: "Not a file" };
    }
    return { ok: true, content: node.content };
  }

  write(
    path: string,
    content: string,
    mode: "overwrite" | "append",
  ): { ok: boolean; error?: string } {
    const segments = resolvePath(this._cwd, path);
    if (segments.length === 0) {
      return { ok: false, error: `${path}: No such file or directory` };
    }
    if (segments.some((segment) => UNSAFE_SEGMENTS.has(segment))) {
      return { ok: false, error: `${path}: invalid path segment` };
    }
    const parentSegments = segments.slice(0, -1);
    const fileName = segments[segments.length - 1]!;

    // Restricted-root check first, readonly-node-first (mirrors resolveLayered's
    // ordering) — the overlay's synthetic root never carries `restricted`, so
    // checking it before the readonly tree would silently bypass the root gate
    // for any single-segment absolute path (e.g. `echo x > /pwned.txt`).
    const parentNode =
      getNode(this.root, parentSegments) ?? getNode(this.overlay, parentSegments);
    if (parentNode === null) {
      return { ok: false, error: `${path}: No such file or directory` };
    }
    const parentAccess = assertAccessible(parentNode);
    if (!parentAccess.ok) {
      return { ok: false, error: parentAccess.error };
    }
    if (parentAccess.node.type !== "dir") {
      return { ok: false, error: `${path}: No such file or directory` };
    }

    // Reject when the target itself already exists as something other than a file —
    // redirecting into an existing dir/binary/executable must error, never silently
    // clobber it (Especificaciones/parser.md §7.2).
    const existingTarget = getNode(this.overlay, segments) ?? getNode(this.root, segments);
    if (existingTarget && existingTarget.type !== "file") {
      return { ok: false, error: `${path}: Is a directory` };
    }

    let resolvedContent = content;
    if (mode === "append") {
      const existing = this.cat(path);
      if (existing.ok && existing.content !== undefined) {
        resolvedContent = existing.content + content;
      }
    }

    const overlayDir = this.ensureOverlayDir(parentSegments);
    overlayDir.children[fileName] = {
      name: fileName,
      type: "file",
      content: resolvedContent,
    };
    return { ok: true };
  }

  // Walks/creates the overlay-only directory chain for `segments`, never touching
  // this.root. Returns the final directory node, ready to receive a child write.
  private ensureOverlayDir(segments: string[]): DirNode {
    let node = this.overlay;
    for (const segment of segments) {
      const existing = node.children[segment];
      if (existing && existing.type === "dir") {
        node = existing;
        continue;
      }
      const created: DirNode = { name: segment, type: "dir", children: {} };
      node.children[segment] = created;
      node = created;
    }
    return node;
  }
}
