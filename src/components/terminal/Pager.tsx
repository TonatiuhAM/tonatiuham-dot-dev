// The pager overlay — full-screen takeover replacing TerminalOutput +
// TerminalPrompt while open (D-03). Two rendering modes driven by
// `state.rendered`: raw source lines (reusing renderOutputLine for link
// detection, D-06) or react-markdown-rendered content (D-02/D-05). Scroll
// position (scrollTop/scrollHeight/clientHeight) is local useState, NOT
// dispatched through terminalReducer — mirrors the PANEL-06 isolation
// precedent so a scroll tick never re-renders Terminal's tree.
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { formatPagerStatusBar } from "./formatPagerStatusBar";
import { computeCurrentLine, computeScrollPercent } from "./computePagerScroll";
import type { PagerData } from "./hooks/terminalReducer";
import { usePagerKeys } from "./hooks/usePagerKeys";
import { renderOutputLine } from "./renderOutputLine";

// Derived from .terminal's own font-size (16px) × line-height (1.2) in
// theme.css — hardcoded rather than read via getComputedStyle at runtime.
const LINE_HEIGHT_PX = 19.2;

export default function Pager({
  state,
  onClose,
  isMobile,
}: {
  state: PagerData;
  onClose: () => void;
  // Task 3 checkpoint follow-up (Plan 05-02): on mobile there is no focused
  // text input inside the pager to summon a keyboard from, so the q/Esc
  // handler below is unreachable — a visible close button is the only exit.
  // Gated on isMobile so desktop keeps its keyboard-only close (unchanged).
  isMobile: boolean;
}) {
  // Used as the status bar's total-line denominator in BOTH modes (matches
  // what real `less` reports: source line count, not visual row count) — see
  // RESEARCH.md Pattern 2. Never used to split content before ReactMarkdown.
  const lines = state.content.split("\n");

  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [scrollHeight, setScrollHeight] = useState(0);
  const [clientHeight, setClientHeight] = useState(0);

  // D-09: every open starts at line 1 / scrollTop 0, no position memory
  // across invocations — runs once on mount. This is also naturally
  // guaranteed by Terminal.tsx (Plan 04-04) always mounting a fresh <Pager>
  // instance (full unmount between opens, never a shared/reused mount).
  useEffect(() => {
    const el = containerRef.current;
    if (el === null) return;
    el.scrollTop = 0;
    setScrollTop(0);
    setScrollHeight(el.scrollHeight);
    setClientHeight(el.clientHeight);
  }, []);

  function handleScroll() {
    const el = containerRef.current;
    if (el === null) return;
    setScrollTop(el.scrollTop);
    setScrollHeight(el.scrollHeight);
    setClientHeight(el.clientHeight);
  }

  // Pager only ever mounts while the pager IS open (Terminal.tsx conditionally
  // renders it), so its own key handler is always active while mounted —
  // enabled is always true from Pager's own perspective. The enabled-gating
  // that matters for Pitfall 3 (keys leaking to the hidden terminal input) is
  // useKeyboardShortcuts's gate in Terminal.tsx, handled in Plan 04-04.
  usePagerKeys(
    {
      onLineDown: () => containerRef.current?.scrollBy({ top: LINE_HEIGHT_PX }),
      onLineUp: () => containerRef.current?.scrollBy({ top: -LINE_HEIGHT_PX }),
      onPageDown: () => containerRef.current?.scrollBy({ top: clientHeight }),
      onPageUp: () => containerRef.current?.scrollBy({ top: -clientHeight }),
      onTop: () => containerRef.current?.scrollTo({ top: 0 }),
      onBottom: () => {
        const el = containerRef.current;
        if (el === null) return;
        el.scrollTo({ top: el.scrollHeight });
      },
      onClose,
    },
    true,
  );

  const currentLine = computeCurrentLine(scrollTop, lines.length, LINE_HEIGHT_PX);
  const percent = computeScrollPercent(scrollTop, scrollHeight, clientHeight);

  return (
    <div className="pager">
      {isMobile && (
        <button
          type="button"
          className="pager-close-button"
          onClick={onClose}
          aria-label="Close pager"
        >
          {"✕"}
        </button>
      )}
      <div className="pager-content" ref={containerRef} onScroll={handleScroll} tabIndex={-1}>
        {state.rendered ? (
          <div className="pager-content--rendered">
            <ReactMarkdown
              components={{
                a: ({ href, children }) => (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="terminal-link">
                    {children}
                  </a>
                ),
              }}
            >
              {state.content}
            </ReactMarkdown>
          </div>
        ) : (
          lines.map((line, i) => (
            <div key={i} className="line-default">
              {renderOutputLine(line)}
            </div>
          ))
        )}
      </div>
      <div className="pager-status-bar">
        {formatPagerStatusBar(state.filename, currentLine, lines.length, percent)}
      </div>
    </div>
  );
}
