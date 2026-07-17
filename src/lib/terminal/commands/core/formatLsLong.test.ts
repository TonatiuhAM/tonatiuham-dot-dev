import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatLongEntry,
  formatPermissions,
  formatSize,
  hashPath,
  iconFor,
  joinVfsPath,
} from "./formatLsLong";
import type { BinaryNode, DirNode, ExecutableNode, FileNode } from "../../vfs/nodes";

describe("hashPath", () => {
  it("hashes a known path to its golden djb2-xor value", () => {
    expect(hashPath("/home/tonatiuham/cmatrix")).toBe(97271237);
  });

  it("hashes a second known path to a different golden value", () => {
    expect(hashPath("/home/tonatiuham/personal")).toBe(328139717);
  });

  it("is deterministic across repeated calls with the same input", () => {
    expect(hashPath("/home/tonatiuham/development")).toBe(hashPath("/home/tonatiuham/development"));
  });
});

describe("formatPermissions", () => {
  it("renders dir permissions with the leading d", () => {
    const node: DirNode = { name: "personal", type: "dir", children: {} };
    expect(formatPermissions(node)).toBe("drwxrwxr-x");
  });

  it("renders file permissions with the fixed dot-prefixed literal", () => {
    const node: FileNode = { name: "about.md", type: "file", content: "x" };
    expect(formatPermissions(node)).toBe(".rwxrwxr-x");
  });

  it("renders executable permissions with the same fixed literal as files", () => {
    const node: ExecutableNode = { name: "cmatrix", type: "executable", commandName: "cmatrix" };
    expect(formatPermissions(node)).toBe(".rwxrwxr-x");
  });

  it("renders binary permissions with the same fixed literal as files", () => {
    const node: BinaryNode = { name: "cv.pdf", type: "binary" };
    expect(formatPermissions(node)).toBe(".rwxrwxr-x");
  });
});

describe("joinVfsPath", () => {
  it("joins a name onto the real root without a double slash", () => {
    expect(joinVfsPath("/", "home")).toBe("/home");
  });

  it("joins a name onto a nested directory path", () => {
    expect(joinVfsPath("/home/tonatiuham", "personal")).toBe("/home/tonatiuham/personal");
  });
});

describe("formatSize", () => {
  it("byte-counts a file's content via UTF-8 encoding, not UTF-16 .length", () => {
    const node: FileNode = { name: "cafe.txt", type: "file", content: "café" };
    expect(formatSize(node, "/home/tonatiuham/cafe.txt")).toBe("5 B");
  });

  it("renders an empty file as 0 B", () => {
    const node: FileNode = { name: "empty.txt", type: "file", content: "" };
    expect(formatSize(node, "/home/tonatiuham/empty.txt")).toBe("0 B");
  });

  it("renders a large file's size in KB with one decimal place", () => {
    const node: FileNode = { name: "big.txt", type: "file", content: "x".repeat(2048) };
    expect(formatSize(node, "/home/tonatiuham/big.txt")).toBe("2.0 KB");
  });

  it("derives a deterministic plausible size for an executable node", () => {
    const node: ExecutableNode = { name: "cmatrix", type: "executable", commandName: "cmatrix" };
    expect(formatSize(node, "/home/tonatiuham/cmatrix")).toBe("170.8 KB");
  });

  it("derives a deterministic plausible size for a directory node (development)", () => {
    const node: DirNode = { name: "development", type: "dir", children: {} };
    expect(formatSize(node, "/home/tonatiuham/development")).toBe("3.7 KB");
  });

  it("derives a deterministic plausible size for a directory node (personal)", () => {
    const node: DirNode = { name: "personal", type: "dir", children: {} };
    expect(formatSize(node, "/home/tonatiuham/personal")).toBe("160 B");
  });

  it("is deterministic across repeated calls with the same node and path", () => {
    const node: DirNode = { name: "development", type: "dir", children: {} };
    expect(formatSize(node, "/home/tonatiuham/development")).toBe(
      formatSize(node, "/home/tonatiuham/development"),
    );
  });
});

describe("formatDate", () => {
  it("formats a known path's golden date (cmatrix)", () => {
    expect(formatDate("/home/tonatiuham/cmatrix")).toBe("Wed Jun 18 13:00:48 2025");
  });

  it("formats a known path's golden date (development)", () => {
    expect(formatDate("/home/tonatiuham/development")).toBe("Fri Oct 04 15:25:40 2024");
  });

  it("formats a known path's golden date (personal)", () => {
    expect(formatDate("/home/tonatiuham/personal")).toBe("Wed Jan 29 04:51:46 2025");
  });

  it("formats a known path's golden date (hidden file)", () => {
    expect(formatDate("/home/tonatiuham/.secret.txt")).toBe("Tue Jul 09 08:55:19 2024");
  });

  it("formats a known path's golden date (nested file)", () => {
    expect(formatDate("/home/tonatiuham/personal/about.md")).toBe("Sun Dec 29 11:46:32 2024");
  });

  it("is deterministic across repeated calls with the same path", () => {
    expect(formatDate("/home/tonatiuham/personal")).toBe(formatDate("/home/tonatiuham/personal"));
  });
});

describe("iconFor", () => {
  it("returns the folder icon for a dir node", () => {
    const node: DirNode = { name: "personal", type: "dir", children: {} };
    expect(iconFor(node)).toBe("");
  });

  it("returns the terminal icon for an executable node", () => {
    const node: ExecutableNode = { name: "cmatrix", type: "executable", commandName: "cmatrix" };
    expect(iconFor(node)).toBe("");
  });

  it("returns the pdf icon for a binary node", () => {
    const node: BinaryNode = { name: "cv.pdf", type: "binary" };
    expect(iconFor(node)).toBe("");
  });

  it("returns the markdown icon for a .md file", () => {
    const node: FileNode = { name: "about.md", type: "file", content: "x" };
    expect(iconFor(node)).toBe("");
  });

  it("returns the generic file icon for a non-.md file", () => {
    const node: FileNode = { name: "contact.md", type: "file", content: "x" };
    expect(iconFor(node)).toBe("");
  });

  it("returns the generic file icon for a hidden plain file, not a special hidden variant", () => {
    const node: FileNode = { name: ".secret.txt", type: "file", content: "shh", hidden: true };
    expect(iconFor(node)).toBe("");
  });
});

describe("formatLongEntry", () => {
  it("composes the full row for an executable node", () => {
    const node: ExecutableNode = { name: "cmatrix", type: "executable", commandName: "cmatrix" };
    expect(formatLongEntry(node, "/home/tonatiuham")).toBe(
      `.rwxrwxr-x  tonatiuham rhcsa   170.8 KB  Wed Jun 18 13:00:48 2025 --  cmatrix`,
    );
  });

  it("composes the full row for a dir node", () => {
    const node: DirNode = { name: "personal", type: "dir", children: {} };
    expect(formatLongEntry(node, "/home/tonatiuham")).toBe(
      `drwxrwxr-x  tonatiuham rhcsa   160 B  Wed Jan 29 04:51:46 2025 --  personal`,
    );
  });

  it("composes the full row for a nested file node", () => {
    const node: FileNode = {
      name: "about.md",
      type: "file",
      content: "# About\nI use Linux and Hyprland daily.\nTest content",
    };
    expect(formatLongEntry(node, "/home/tonatiuham/personal")).toBe(
      `.rwxrwxr-x  tonatiuham rhcsa   52 B  Sun Dec 29 11:46:32 2024 --  about.md`,
    );
  });
});
