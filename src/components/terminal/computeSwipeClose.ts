// Pure swipe-delta-past-threshold decision for the mobile panel's
// swipe-down-to-close gesture (MOB-06/MOB-07 groundwork for Plan 05-04's
// PanelShell.tsx). No locked spec value for the threshold exists yet
// (RESEARCH.md Assumption A2) — 60px is the chosen default.
export function computeSwipeClose(startY: number, currentY: number, thresholdPx = 60): boolean {
  return currentY - startY > thresholdPx;
}
