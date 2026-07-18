// Pure scroll-position math for the pager overlay, factored out of Pager.tsx
// so it has automated coverage without mounting a DOM/hook renderer — mirrors
// useCommandHistory.ts's computeHistoryNavigation extraction precedent.
export function computeCurrentLine(scrollTop: number, totalLines: number, lineHeightPx: number): number {
  return Math.min(totalLines, Math.floor(scrollTop / lineHeightPx) + 1);
}

export function computeScrollPercent(scrollTop: number, scrollHeight: number, clientHeight: number): number {
  if (scrollHeight <= clientHeight) return 100;
  return Math.round((scrollTop / (scrollHeight - clientHeight)) * 100);
}
