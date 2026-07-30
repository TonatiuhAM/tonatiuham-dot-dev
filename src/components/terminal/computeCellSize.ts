// Pure, uncapped cell-size calculator for the tetris board canvas (D-02).
// Co-located with TetrisCanvas.tsx, same pattern as matrixRain.ts next to
// CmatrixCanvas.tsx — kept DOM-free so it's unit-testable under plain Vitest.
//
// No cap is needed here, unlike cmatrix's font size: Tetris has a FIXED
// 10-wide x 20-tall grid, so the entire board is always fully visible no
// matter how large or small each cell renders. Filling the available
// canvas area — min(width/gridWidth, height/gridHeight), uncapped — just
// makes the same board bigger on a bigger screen, which is exactly the
// desired "fill the terminal/panel" behavior on every viewport, including
// mobile's full-view panel replacement. A cell-size cap was previously
// added here by mistake (mirroring cmatrix's mobile font cap), but it does
// not apply to Tetris: cmatrix's rain gets coarser/less legible with fewer,
// larger glyphs at a fixed font size, while Tetris's board never gets
// "coarser" — it just gets bigger, which is desirable.
export function computeCellSize(
  canvasWidth: number,
  canvasHeight: number,
  gridWidth: number,
  gridHeight: number,
): number {
  return Math.min(canvasWidth / gridWidth, canvasHeight / gridHeight);
}
