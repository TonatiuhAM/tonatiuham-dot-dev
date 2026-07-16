// Renders the scrollable list of past output lines
import { useEffect, useRef } from "react";
import type { OutputLine as OutputLineData } from "./hooks/terminalReducer";
import OutputLineRow from "./OutputLine";

export default function TerminalOutput({ lines }: { lines: OutputLineData[] }) {
  const containerRef = useRef<HTMLDivElement>(null);

  // This is the only scrolling region in the terminal (the live prompt
  // below it is pinned outside the scroll area by the .terminal flex
  // layout in theme.css) — so keeping it scrolled to bottom on every
  // append is what keeps the newest output visible, right above the
  // always-visible live prompt. Runs on mount too (harmless no-op with an
  // empty/short initial buffer), on every submit, and whenever new lines
  // are appended, since `lines` is a fresh array reference each time.
  useEffect(() => {
    const el = containerRef.current;
    if (el === null) return;
    el.scrollTop = el.scrollHeight;
  }, [lines]);

  return (
    <div className="terminal-output" ref={containerRef}>
      {lines.map((line) => (
        <OutputLineRow key={line.id} line={line} />
      ))}
    </div>
  );
}
