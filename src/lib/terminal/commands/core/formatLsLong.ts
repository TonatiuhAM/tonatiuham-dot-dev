// Pure, deterministic eza-style long-format row formatting for `ls` (D-01..D-04).
// Every value is derived by hashing the entry's full VFS path — never a
// current-time or random read — so the same path always renders the same
// permissions/owner/group/size/date/icon across visits and builds.
import type { NodeType, VFSNode } from "../../vfs/nodes";

// D-02: owner/group are fixed literals, not derived from anything.
const OWNER = "tonatiuham";
const GROUP = "rhcsa";

// Nerd Font Mono codepoints (verified present in public/fonts/JetBrainsMono-Regular.woff2's
// cmap by Task 1's build step) — one icon per VFSNode "kind".
const ICON_DIR = ""; // fa-folder
const ICON_EXECUTABLE = ""; // fa-terminal
const ICON_BINARY = ""; // fa-file_pdf_o
const ICON_MARKDOWN = ""; // dev-markdown
const ICON_FILE = ""; // fa-file_o

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// Fixed reference instant — never read the current wall-clock time. This is
// what makes the rendered date stable forever regardless of when a visitor
// loads the page.
const ANCHOR_MS = Date.UTC(2026, 0, 1, 0, 0, 0);
const TWO_YEARS_DAYS = 730;
const SECONDS_PER_DAY = 86400;

// djb2-xor hash, made well-defined across JS runtimes via Math.imul (32-bit
// multiply overflow is spec-guaranteed identical everywhere, unlike `*`).
export function hashPath(path: string): number {
  let hash = 5381;
  for (let i = 0; i < path.length; i++) {
    hash = (Math.imul(hash, 33) ^ path.charCodeAt(i)) >>> 0;
  }
  return hash >>> 0;
}

export function formatPermissions(node: VFSNode): string {
  return node.type === "dir" ? "drwxrwxr-x" : ".rwxrwxr-x";
}

export function joinVfsPath(dirPath: string, name: string): string {
  return dirPath === "/" ? `/${name}` : `${dirPath}/${name}`;
}

// Deterministic "plausible" byte count for node types that never carry real
// content (dir/executable/binary) — hashed off `${nodeType}:${fullPath}` so
// distinct node types at the same path never collide.
function plausibleSize(nodeType: Exclude<NodeType, "file">, fullPath: string): number {
  const base = nodeType === "dir" ? 64 : 2048;
  const spread = nodeType === "dir" ? 4096 : 200000;
  return base + (hashPath(`${nodeType}:${fullPath}`) % spread);
}

function renderBytes(bytes: number): string {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

export function formatSize(node: VFSNode, fullPath: string): string {
  if (node.type === "file") {
    // UTF-8 byte length, not `.length` (UTF-16 code units) — multi-byte
    // characters would otherwise undercount.
    return renderBytes(new TextEncoder().encode(node.content).length);
  }
  return renderBytes(plausibleSize(node.type, fullPath));
}

export function formatDate(fullPath: string): string {
  const hash = hashPath(fullPath);
  const dayOffset = hash % TWO_YEARS_DAYS;
  const secondsOfDay = Math.floor(hash / TWO_YEARS_DAYS) % SECONDS_PER_DAY;
  const ms = ANCHOR_MS - dayOffset * SECONDS_PER_DAY * 1000 + secondsOfDay * 1000;
  const date = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  const weekday = WEEKDAYS[date.getUTCDay()];
  const month = MONTHS[date.getUTCMonth()];
  const day = pad(date.getUTCDate());
  const hours = pad(date.getUTCHours());
  const minutes = pad(date.getUTCMinutes());
  const seconds = pad(date.getUTCSeconds());
  const year = date.getUTCFullYear();
  return `${weekday} ${month} ${day} ${hours}:${minutes}:${seconds} ${year}`;
}

export function iconFor(node: VFSNode): string {
  switch (node.type) {
    case "dir":
      return ICON_DIR;
    case "executable":
      return ICON_EXECUTABLE;
    case "binary":
      return ICON_BINARY;
    case "file":
      return node.name.endsWith(".md") ? ICON_MARKDOWN : ICON_FILE;
  }
}

export function formatLongEntry(node: VFSNode, dirPath: string): string {
  const fullPath = joinVfsPath(dirPath, node.name);
  return `${formatPermissions(node)}  ${OWNER} ${GROUP}   ${formatSize(node, fullPath)}  ${formatDate(fullPath)} -- ${iconFor(node)} ${node.name}`;
}
