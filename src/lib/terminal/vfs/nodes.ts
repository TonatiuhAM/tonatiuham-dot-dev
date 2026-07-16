// VFS node type definitions

export type NodeType = "dir" | "file" | "executable" | "binary";

interface BaseNode {
  name: string;
  type: NodeType;
  // true for dotfile-style entries: hidden from `ls`/`tree`, visible via
  // `ls -a`. Lives on the base (not just FileNode) because the spec's hidden
  // trap entry (/home/.secret-files/, Especificaciones/vfs.md #3) is a
  // DIRECTORY — hiding must work for every node type.
  hidden?: boolean;
}

export interface DirNode extends BaseNode {
  type: "dir";
  children: Record<string, VFSNode>;
  // true only for the real root "/" — blocks navigation above /home
  restricted?: boolean;
  restrictedMessage?: string;
  // Prepended by `ls` on escalating trap directories (e.g. area51/) — see VFS-01
  listingMessage?: string;
}

export interface FileNode extends BaseNode {
  type: "file";
  content: string;
}

export interface ExecutableNode extends BaseNode {
  type: "executable";
  // Points to a key in the command registry — no behavior lives here
  commandName: string;
}

export interface BinaryNode extends BaseNode {
  type: "binary";
  // Behavior on `cat` is TBD (reject / download / open-tab)
  downloadUrl?: string;
}

export type VFSNode = DirNode | FileNode | ExecutableNode | BinaryNode;
