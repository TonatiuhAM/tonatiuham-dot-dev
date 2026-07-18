// Pure status-bar text formatter for the pager overlay — no rounding/clamping
// logic here; the caller (Pager.tsx, Plan 04-03) passes already-computed
// integers. Kept dependency-free so it's testable under plain Node Vitest.
export function formatPagerStatusBar(
  filename: string,
  currentLine: number,
  totalLines: number,
  percent: number,
): string {
  return `${filename} — línea ${currentLine}/${totalLines} (${percent}%) — q para salir`;
}
