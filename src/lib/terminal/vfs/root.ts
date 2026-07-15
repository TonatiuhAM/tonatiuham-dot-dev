// Root "/" node — locked so the user can never navigate above /home
import type { DirNode } from "./nodes";

export const ROOT: DirNode = {
  name: "/",
  type: "dir",
  locked: true,
  children: {}, // populated at build time by build-tree.ts
};
