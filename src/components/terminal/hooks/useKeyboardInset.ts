// Binds a window.visualViewport resize+scroll listener while mounted, and
// writes the live keyboard-avoidance offset to the --keyboard-inset CSS
// custom property (D-08/D-09) — theme.css's .terminal padding-bottom
// calc() is the sole consumer, so no JS positioning code is needed anywhere
// else. Mirrors usePagerKeys.ts's useEffect-with-cleanup shape.
//
// Both "resize" and "scroll" are required: "resize" alone misses iOS
// Safari's independent offsetTop shift when the keyboard opens
// (RESEARCH.md Pitfall 1) — only "scroll" fires for that case on some
// versions, so both are subscribed to be safe.
//
// Returns early (a graceful no-op) on browsers/WebViews without the
// visualViewport API — CONTEXT.md's Claude's-Discretion note accepts
// degrading to Phase 1's 100dvh-only behavior there, since --keyboard-inset
// simply stays at its :root default of 0px.
import { useEffect } from "react";
import { computeKeyboardInset } from "../computeKeyboardInset";

export function useKeyboardInset(): void {
  useEffect(() => {
    if (typeof window === "undefined" || !window.visualViewport) return;
    const vv = window.visualViewport;

    function update() {
      const inset = computeKeyboardInset(window.innerHeight, vv.height, vv.offsetTop);
      document.documentElement.style.setProperty("--keyboard-inset", `${inset}px`);
    }

    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);
}
