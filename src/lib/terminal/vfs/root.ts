// Root "/" node — restricted so the user can never navigate above /home
import type { DirNode } from "./nodes";

export const ROOT: DirNode = {
  name: "/",
  type: "dir",
  restricted: true,
  restrictedMessage:
    "Se que te mata la curiosidad, pero verdaderamente no hay NADA que ver ;)",
  children: {}, // populated at build time by build-tree.ts
};
