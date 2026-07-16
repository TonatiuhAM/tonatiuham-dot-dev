// Reads src/content/vfs/** via import.meta.glob and builds the VFS tree
// Each file path on disk becomes its corresponding VFS path
import type { MarkdownInstance } from "astro";
import type { BinaryNode, DirNode, FileNode } from "./nodes";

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

// Used only to strip the glob-relative prefix from returned keys — never
// passed into import.meta.glob itself.
const GLOB_PREFIX = "../../../content/vfs/";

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
    const segments = relative.split("/"); // e.g. ["home", "tonatiuham", "README.md"]
    const cursor = walkToParent(root, segments);

    const filename = segments[segments.length - 1];
    const fileNode: FileNode = {
      name: filename,
      type: "file",
      content: mod.rawContent(), // frontmatter already stripped by Astro
    };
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
    cursor.children[filename] = binaryNode;
  }

  return root;
}
