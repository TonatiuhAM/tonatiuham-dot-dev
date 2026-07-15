// VFS class: the only public API for filesystem operations
import type { DirNode, VFSNode } from "./nodes";

export class VFS {
  private root: DirNode;
  private _cwd: string;

  constructor(root: DirNode, initialCwd = "/home/tonatiuham") {
    this.root = root;
    this._cwd = initialCwd;
  }

  get cwd(): string {
    return this._cwd;
  }

  resolve(_path: string): VFSNode | null {
    return null;
  }

  ls(_path?: string): VFSNode[] {
    return [];
  }

  cd(_path: string): { ok: boolean; error?: string } {
    return { ok: false, error: "not implemented" };
  }

  cat(_path: string): { ok: boolean; content?: string; error?: string } {
    return { ok: false, error: "not implemented" };
  }
}
