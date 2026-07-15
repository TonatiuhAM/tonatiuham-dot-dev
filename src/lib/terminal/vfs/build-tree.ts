// Reads src/content/vfs/** via import.meta.glob and builds the VFS tree
// Each file path on disk becomes its corresponding VFS path
import type { DirNode } from "./nodes";

export async function buildTree(): Promise<DirNode> {
  // TODO: use import.meta.glob("../../content/vfs/**/*.md") to populate tree
  return {
    name: "/",
    type: "dir",
    locked: true,
    children: [],
  };
}
