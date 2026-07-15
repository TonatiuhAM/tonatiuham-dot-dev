// VFS node type definitions

export type NodeType = "dir" | "file" | "executable" | "binary";

interface BaseNode {
  name: string;
  type: NodeType;
  locked?: boolean;
}

export interface DirNode extends BaseNode {
  type: "dir";
  children: Record<string, VFSNode>;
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
  url?: string;
}

export type VFSNode = DirNode | FileNode | ExecutableNode | BinaryNode;
