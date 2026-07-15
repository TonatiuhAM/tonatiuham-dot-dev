// Reads src/content/vfs/** via import.meta.glob and builds the VFS tree
// Each file path on disk becomes its corresponding VFS path
import type { MarkdownInstance } from "astro";
import type { DirNode, FileNode } from "./nodes";

// Pattern argument must stay a string literal — Vite requires static
// analyzability of import.meta.glob's first argument.
const files = import.meta.glob<MarkdownInstance<Record<string, unknown>>>(
  "../../../content/vfs/**/*.md",
  { eager: true },
);

// Used only to strip the glob-relative prefix from returned keys — never
// passed into import.meta.glob itself.
const GLOB_PREFIX = "../../../content/vfs/";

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

    const filename = segments[segments.length - 1];
    const fileNode: FileNode = {
      name: filename,
      type: "file",
      content: mod.rawContent(), // frontmatter already stripped by Astro
    };
    cursor.children[filename] = fileNode;
  }

  return root;
}
