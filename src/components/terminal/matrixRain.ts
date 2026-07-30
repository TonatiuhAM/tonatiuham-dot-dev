// Pure, DOM-free matrix-rain engine for the `cmatrix` panel (PANEL-01).
// STUB — RED phase of TDD, implementation lands in the next commit.

export interface MatrixRainState {
  columns: number[];
  columnCount: number;
  charset: string;
}

export const MATRIX_GREEN = "#9ece6a";

export function createMatrixRainState(
  _canvasWidth: number,
  _canvasHeight: number,
  _fontSize: number,
): MatrixRainState {
  throw new Error("not implemented");
}

export function tickMatrixRain(
  _state: MatrixRainState,
  _canvasHeightInRows: number,
  _rng: () => number = Math.random,
): void {
  throw new Error("not implemented");
}

export function paintMatrixRain(
  _ctx: CanvasRenderingContext2D,
  _state: MatrixRainState,
  _fontSize: number,
): void {
  throw new Error("not implemented");
}
