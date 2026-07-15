// VFS also exposes this as an ExecutableNode at /home/cmatrix
import type { Command } from "../types";

export const cmatrix: Command = {
  name: "cmatrix",
  description: "Matrix rain animation",
  execute(_args, _stdin, _ctx) {
    return { kind: "error", message: "not implemented" };
  },
};
