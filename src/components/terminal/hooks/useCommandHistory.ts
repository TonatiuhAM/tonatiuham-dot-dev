// Arrow-Up/Down recall over the session's submitted-command list. The cursor
// arithmetic is factored into a pure function (computeHistoryNavigation) so it
// has automated coverage without needing a hook renderer (see RESEARCH.md
// Open Question #1) — useCommandHistory itself is a thin useState wrapper.
import { useState } from "react";

// `cursor` is an index into `history`, or `null` when navigation hasn't
// started yet (or has moved past the newest entry back to a blank line).
// Never mutates `history` or `cursor`.
export function computeHistoryNavigation(
  history: readonly string[],
  cursor: number | null,
  direction: "prev" | "next",
): { cursor: number | null; value: string | undefined } {
  if (history.length === 0) {
    return { cursor: null, value: undefined };
  }

  if (direction === "prev") {
    const nextCursor = cursor === null ? history.length - 1 : Math.max(cursor - 1, 0);
    return { cursor: nextCursor, value: history[nextCursor] };
  }

  // direction === "next"
  if (cursor === null || cursor >= history.length - 1) {
    // Already past the newest entry (or never navigated) — Down-arrow lands
    // on a blank line, matching real shell behavior.
    return { cursor: null, value: "" };
  }
  const nextCursor = cursor + 1;
  return { cursor: nextCursor, value: history[nextCursor] };
}

export interface UseCommandHistoryResult {
  prev: () => string | undefined;
  next: () => string | undefined;
  reset: () => void;
}

export function useCommandHistory(history: readonly string[]): UseCommandHistoryResult {
  const [cursor, setCursor] = useState<number | null>(null);

  return {
    prev: () => {
      const result = computeHistoryNavigation(history, cursor, "prev");
      setCursor(result.cursor);
      return result.value;
    },
    next: () => {
      const result = computeHistoryNavigation(history, cursor, "next");
      setCursor(result.cursor);
      return result.value;
    },
    reset: () => setCursor(null),
  };
}
