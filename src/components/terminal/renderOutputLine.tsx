// XSS-safe link rendering for terminal output (UI-03).
//
// Never produces an HTML string and never bypasses React's DOM sanitizer —
// the source text is split into an array of plain-string and <a>-element
// segments, returned directly as ReactNode[] children. React escapes plain
// string children automatically, so there is no HTML-injection surface.
import type { ReactNode } from "react";

// Matches [label](url) first (more specific), then bare http(s):// URLs.
// Order matters: run markdown-link extraction first so a URL inside
// `[label](url)` isn't ALSO matched by the bare-URL pass.
const MD_LINK_RE = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
const BARE_URL_RE = /(https?:\/\/[^\s]+)/g;

export function renderOutputLine(text: string): ReactNode[] {
  // A blank line inside multi-line command output (man/help section breaks,
  // Markdown paragraph gaps) must still paint one line of height. An empty
  // <div> has no text node and no strut, so real browsers collapse it to
  // 0px (invisible under jsdom — see terminalReducer.ts's note). A
  // zero-width space is invisible but IS a text node, so the line box gets
  // its normal line-height (WR-04).
  if (text === "") return ["\u200B"];

  const nodes: ReactNode[] = [];
  let key = 0;

  // First pass: split on markdown links, keeping delimiters via a manual scan.
  let cursor = 0;
  let match: RegExpExecArray | null;
  MD_LINK_RE.lastIndex = 0;
  while ((match = MD_LINK_RE.exec(text)) !== null) {
    if (match.index > cursor) {
      nodes.push(...linkifyBareUrls(text.slice(cursor, match.index), key));
      key += 1;
    }
    const [, label, url] = match;
    nodes.push(
      <a key={`md-${key++}`} href={url} target="_blank" rel="noopener noreferrer" className="terminal-link">
        {label}
      </a>,
    );
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) {
    nodes.push(...linkifyBareUrls(text.slice(cursor), key));
  }
  return nodes;
}

function linkifyBareUrls(segment: string, keyBase: number): ReactNode[] {
  const parts = segment.split(BARE_URL_RE);
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <a
        key={`url-${keyBase}-${i}`}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="terminal-link"
      >
        {part}
      </a>
    ) : (
      part
    ),
  );
}
