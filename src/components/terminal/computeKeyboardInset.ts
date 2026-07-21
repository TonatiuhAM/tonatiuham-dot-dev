// Pure px-inset math for the mobile keyboard-avoidance layer, factored out of
// useKeyboardInset.ts so it has automated coverage without mounting a
// DOM/hook renderer — mirrors computePagerScroll.ts's extraction precedent.
//
// vvOffsetTop accounts for iOS Safari's behavior of shifting the
// visualViewport's top edge down (rather than only shrinking its height)
// when the keyboard opens — RESEARCH.md Pitfall 1. Math.max(0, ...) clamps
// the result so a viewport measurement momentarily taller than innerHeight
// (e.g. during a resize transition) never produces a negative inset.
export function computeKeyboardInset(innerHeight: number, vvHeight: number, vvOffsetTop: number): number {
  return Math.max(0, innerHeight - vvHeight - vvOffsetTop);
}
