// Binds the pager's own keydown listener (j/k, space/b, g/G, q/Esc) while
// the pager is mounted. Mirrors useKeyboardShortcuts.ts's exact enabled-gate
// structure: when `enabled` is false, the effect returns before ever calling
// document.addEventListener — no listener exists at all (Pitfall 3).
import { useEffect } from "react";
import { mapKeyToPagerAction } from "../pagerKeyMapping";

export interface PagerKeyHandlers {
  onLineDown: () => void;
  onLineUp: () => void;
  onPageDown: () => void;
  onPageUp: () => void;
  onTop: () => void;
  onBottom: () => void;
  onClose: () => void;
}

export function usePagerKeys(handlers: PagerKeyHandlers, enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;

    function onKeyDown(e: KeyboardEvent) {
      const action = mapKeyToPagerAction(e.key);
      if (action === null) return;
      // Every matched action prevents default unconditionally (Pitfall 3,
      // point 3) — this stops j/k/g/G/Space/etc. from leaking to any other
      // listener (e.g. page scroll, a hidden text input) while the pager owns
      // the keyboard.
      e.preventDefault();
      switch (action) {
        case "line-down":
          handlers.onLineDown();
          break;
        case "line-up":
          handlers.onLineUp();
          break;
        case "page-down":
          handlers.onPageDown();
          break;
        case "page-up":
          handlers.onPageUp();
          break;
        case "top":
          handlers.onTop();
          break;
        case "bottom":
          handlers.onBottom();
          break;
        case "close":
          handlers.onClose();
          break;
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [enabled, handlers]);
}
