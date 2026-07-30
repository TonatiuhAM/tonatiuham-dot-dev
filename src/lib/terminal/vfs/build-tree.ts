// Reads src/content/vfs/** via import.meta.glob and builds the VFS tree
// Each file path on disk becomes its corresponding VFS path
import type { MarkdownInstance } from "astro";
import type { BinaryNode, DirNode, ExecutableNode, FileNode } from "./nodes";

// Pattern argument must stay a string literal — Vite requires static
// analyzability of import.meta.glob's first argument.
const files = import.meta.glob<MarkdownInstance<Record<string, unknown>>>(
  "../../../content/vfs/**/*.md",
  { eager: true },
);

// Non-Markdown binary content (currently just the CV PDF) — intentionally
// NOT `{ eager: true }`. This call is used only to enumerate matching file
// paths via Object.keys(...); the lazy loader functions are never invoked,
// so the placeholder bytes never end up in the bundle. The real downloadable
// asset lives under public/, served statically by Astro.
const binaryFiles = import.meta.glob("../../../content/vfs/**/*.pdf");

// Raw-text trap content (`_traps/`) — separate from the `.md` glob above
// because these files carry no Astro frontmatter to strip; `?raw` returns
// the exact on-disk bytes as a plain string (RESEARCH.md Pitfall 2). Kept as
// its own glob call rather than merging into the `.md` pattern's brace
// group, so the `.md` loop's `mod.rawContent()` call stays untouched.
const textFiles = import.meta.glob<string>("../../../content/vfs/**/*.txt", {
  eager: true,
  query: "?raw",
  import: "default",
});

// Used only to strip the glob-relative prefix from returned keys — never
// passed into import.meta.glob itself.
const GLOB_PREFIX = "../../../content/vfs/";

// `_traps/` is an on-disk-only organizational segment (keeps trap content
// grouped in one place) that must never appear in the VFS path a user sees
// (Especificaciones/vfs.md — traps live directly under /home/). Stripped
// from every glob loop's computed segments (D-05).
function stripTrapsSegment(segments: string[]): string[] {
  return segments.filter((seg) => seg !== "_traps");
}

// Dotfile convention: an on-disk name starting with "." becomes a hidden VFS
// node (omitted by `ls`/`tree`, visible via `ls -a`), matching the spec's
// /home/.secret-files/ trap entry (Especificaciones/vfs.md #3). Exported so
// the derivation rule has direct test coverage.
export function isHiddenName(name: string): boolean {
  return name.startsWith(".");
}

// Astro's rawContent() removes the frontmatter block but keeps the blank
// lines that surrounded it, so content would start with empty lines that
// `cat` renders as a visible gap. Exported for direct test coverage.
export function stripSurroundingBlankLines(raw: string): string {
  return raw.replace(/^(?:[ \t]*\r?\n)+/, "").replace(/\s+$/, "");
}

// Walks/creates the directory chain for every segment except the last
// (the filename), returning the parent DirNode ready to receive a child.
// Shared by both the .md and .pdf glob loops so directory-node construction
// never gets duplicated between them.
function walkToParent(root: DirNode, segments: string[]): DirNode {
  let cursor: DirNode = root;
  for (let i = 0; i < segments.length - 1; i++) {
    const seg = segments[i];
    const existing = cursor.children[seg];
    if (existing && existing.type === "dir") {
      cursor = existing;
    } else {
      const next: DirNode = { name: seg, type: "dir", children: {} };
      if (isHiddenName(seg)) next.hidden = true;
      cursor.children[seg] = next;
      cursor = next;
    }
  }
  return cursor;
}

export async function buildTree(): Promise<DirNode> {
  const root: DirNode = {
    name: "/",
    type: "dir",
    restricted: true,
    restrictedMessage:
      "Se que te mata la curiosidad, pero verdaderamente no hay NADA que ver ;)",
    children: {},
  };

  for (const [key, mod] of Object.entries(files)) {
    const relative = key.startsWith(GLOB_PREFIX) ? key.slice(GLOB_PREFIX.length) : key;
    const segments = stripTrapsSegment(relative.split("/")); // e.g. ["home", "tonatiuham", "README.md"]
    const cursor = walkToParent(root, segments);

    const filename = segments[segments.length - 1];
    const fileNode: FileNode = {
      name: filename,
      type: "file",
      content: stripSurroundingBlankLines(mod.rawContent()), // frontmatter stripped by Astro; blank-line residue trimmed here
    };
    if (isHiddenName(filename)) fileNode.hidden = true;
    cursor.children[filename] = fileNode;
  }

  // Raw-text trap files (`_traps/**/*.txt`) — same walk/hidden shape as the
  // `.md` loop above, but content is used verbatim (no frontmatter to strip,
  // RESEARCH.md Pitfall 7 — `.trimEnd()` only, never `stripSurroundingBlankLines`).
  for (const [key, raw] of Object.entries(textFiles)) {
    const relative = key.startsWith(GLOB_PREFIX) ? key.slice(GLOB_PREFIX.length) : key;
    const segments = stripTrapsSegment(relative.split("/"));
    const cursor = walkToParent(root, segments);

    const filename = segments[segments.length - 1];
    const fileNode: FileNode = {
      name: filename,
      type: "file",
      content: raw.trimEnd(),
    };
    if (isHiddenName(filename)) fileNode.hidden = true;
    cursor.children[filename] = fileNode;
  }

  for (const key of Object.keys(binaryFiles)) {
    const relative = key.startsWith(GLOB_PREFIX) ? key.slice(GLOB_PREFIX.length) : key;
    const segments = relative.split("/"); // e.g. ["home", "tonatiuham", "profession", "cv_actualizado.pdf"]
    const cursor = walkToParent(root, segments);

    const filename = segments[segments.length - 1];
    const binaryNode: BinaryNode = {
      name: filename,
      type: "binary",
      downloadUrl: "/" + filename,
    };
    if (isHiddenName(filename)) binaryNode.hidden = true;
    cursor.children[filename] = binaryNode;
  }

  // Decorative executables at /home/ (Especificaciones/vfs.md, estructura.md
  // rule 2): they must appear in `ls /home` like binaries in $PATH, but carry
  // no behavior — commandName points at the registry, where the real logic
  // lives. They can't come from the Markdown glob (they aren't content
  // files), so they are injected here after the glob loops (WR-06).
  const home = root.children["home"];
  if (home?.type === "dir") {
    const cmatrixNode: ExecutableNode = {
      name: "cmatrix",
      type: "executable",
      commandName: "cmatrix",
    };
    const tetrisNode: ExecutableNode = {
      name: "tetris",
      type: "executable",
      commandName: "tetris",
    };
    home.children["cmatrix"] = cmatrixNode;
    home.children["tetris"] = tetrisNode;

    // `.secret-files` hidden-rename (RESEARCH.md Pitfall 1): a literal
    // dot-prefixed directory segment is invisible to import.meta.glob in
    // this Vite version, so Task 1 authored the on-disk trap directory as
    // `secret-files` (no dot). The dot only ever exists in the VFS tree,
    // applied here as a post-process rename after the glob loops finish.
    const secretFiles = home.children["secret-files"];
    if (secretFiles?.type === "dir") {
      delete home.children["secret-files"];
      secretFiles.name = ".secret-files";
      secretFiles.hidden = true;
      home.children[".secret-files"] = secretFiles;
    }

    // area51 4-level escalating `listingMessage` (EGG-07) — locked copy from
    // 06-UI-SPEC.md's Copywriting Contract, one string per nesting level.
    const area51 = home.children["area51"];
    if (area51?.type === "dir") {
      area51.listingMessage = "¿Sigues aquí?";
      const noEntrar = area51.children["no-entrar"];
      if (noEntrar?.type === "dir") {
        noEntrar.listingMessage = "En serio, da la vuelta";
        const deVerdad = noEntrar.children["de-verdad"];
        if (deVerdad?.type === "dir") {
          deVerdad.listingMessage = "Última oportunidad...";
          const ultimaAdvertencia = deVerdad.children["ultima-advertencia"];
          if (ultimaAdvertencia?.type === "dir") {
            ultimaAdvertencia.listingMessage = "Ok, tú te lo buscaste";
          }
        }
      }
    }
  }

  return root;
}
