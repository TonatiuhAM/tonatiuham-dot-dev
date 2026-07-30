// Four-feature Tetris placement heuristic (aggregate height / complete
// lines / holes / bumpiness) — the standard, already-tuned technique
// (RESEARCH.md Pattern 2, citing Yiyuan Lee's "Tetris AI") rather than
// ad-hoc weights invented from scratch. DOM-free; imports the engine's
// own primitives instead of redefining them.
import {
  PIECE_SHAPES,
  clearFullLines,
  collides,
  lockPiece,
  type Grid,
  type Piece,
  type PieceType,
} from "./tetrisEngine";

export const WEIGHTS = {
  aggregateHeight: -0.510066,
  completeLines: 0.760666,
  holes: -0.35663,
  bumpiness: -0.184483,
};

function columnHeights(grid: Grid): number[] {
  const width = grid[0]?.length ?? 0;
  const height = grid.length;
  const heights = new Array<number>(width).fill(0);
  for (let col = 0; col < width; col++) {
    for (let row = 0; row < height; row++) {
      if (grid[row][col] !== 0) {
        heights[col] = height - row;
        break;
      }
    }
  }
  return heights;
}

export function aggregateHeight(grid: Grid): number {
  return columnHeights(grid).reduce((sum, h) => sum + h, 0);
}

export function countHoles(grid: Grid): number {
  const width = grid[0]?.length ?? 0;
  const height = grid.length;
  let holes = 0;
  for (let col = 0; col < width; col++) {
    let seenFilled = false;
    for (let row = 0; row < height; row++) {
      if (grid[row][col] !== 0) {
        seenFilled = true;
      } else if (seenFilled) {
        holes++;
      }
    }
  }
  return holes;
}

export function bumpiness(grid: Grid): number {
  const heights = columnHeights(grid);
  let total = 0;
  for (let i = 0; i < heights.length - 1; i++) {
    total += Math.abs(heights[i] - heights[i + 1]);
  }
  return total;
}

function countCompleteLines(grid: Grid): number {
  return grid.filter((row) => row.every((cell) => cell !== 0)).length;
}

export function scoreGrid(grid: Grid): number {
  return (
    WEIGHTS.aggregateHeight * aggregateHeight(grid) +
    WEIGHTS.completeLines * countCompleteLines(grid) +
    WEIGHTS.holes * countHoles(grid) +
    WEIGHTS.bumpiness * bumpiness(grid)
  );
}

export function simulateDrop(
  grid: Grid,
  pieceType: PieceType,
  rotationIndex: number,
  col: number,
): { grid: Grid; linesCleared: number } | null {
  const stateCount = PIECE_SHAPES[pieceType].length;
  const normalizedRotation = rotationIndex % stateCount;
  let piece: Piece = { type: pieceType, rotationIndex: normalizedRotation, row: 0, col };
  if (collides(grid, piece)) return null; // spawn-blocked from this starting row

  while (!collides(grid, { ...piece, row: piece.row + 1 })) {
    piece = { ...piece, row: piece.row + 1 };
  }

  const locked = lockPiece(grid, piece);
  const cleared = clearFullLines(locked);
  return { grid: cleared.grid, linesCleared: cleared.cleared };
}

export function pickBestPlacement(
  grid: Grid,
  pieceType: PieceType,
): { rotationIndex: number; column: number } {
  const stateCount = PIECE_SHAPES[pieceType].length;
  const width = grid[0]?.length ?? 0;
  let best: { rotationIndex: number; column: number; score: number } | null = null;

  for (let rotationIndex = 0; rotationIndex < stateCount; rotationIndex++) {
    const shapeWidth = PIECE_SHAPES[pieceType][rotationIndex][0].length;
    for (let column = 0; column <= width - shapeWidth; column++) {
      const result = simulateDrop(grid, pieceType, rotationIndex, column);
      if (result === null) continue;
      const score = scoreGrid(result.grid) + WEIGHTS.completeLines * result.linesCleared;
      if (best === null || score > best.score) {
        best = { rotationIndex, column, score };
      }
    }
  }

  // A legal placement always exists on a non-topped-out grid (the piece
  // that would top out is caught by tetrisGameStep.ts's own collides()
  // check before pickBestPlacement is ever called for it) — this fallback
  // only guards against being called directly with an already-full grid.
  return best ?? { rotationIndex: 0, column: 0 };
}
