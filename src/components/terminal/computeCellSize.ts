// Pure, capped cell-size calculator for the tetris board canvas (D-02).
// Co-located with TetrisCanvas.tsx, same pattern as matrixRain.ts next to
// CmatrixCanvas.tsx — kept DOM-free so it's unit-testable under plain Vitest.
//
// Mobile's full-view panel replacement (Especificaciones/diseno-general.md's
// "Mobile UX" full-view swap) gives the fixed 10-wide/20-tall grid far more
// canvas area than desktop's 45% split pane ever did — an unconstrained
// min(width/gridWidth, height/gridHeight) ratio blows the board up into
// oversized blocks on a tall phone viewport. Capping at MAX_CELL_SIZE keeps
// the board legible as a classic Tetris silhouette instead of a few giant
// squares, while never shrinking an already-reasonable (smaller) board.
export const MAX_CELL_SIZE = 24;

export function computeCellSize(
  canvasWidth: number,
  canvasHeight: number,
  gridWidth: number,
  gridHeight: number,
): number {
  const unconstrained = Math.min(canvasWidth / gridWidth, canvasHeight / gridHeight);
  return Math.min(unconstrained, MAX_CELL_SIZE);
}
