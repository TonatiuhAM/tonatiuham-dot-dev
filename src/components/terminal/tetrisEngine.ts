// DOM-free Tetris simulation core: grid, standard tetromino shapes, spawn,
// collision, rotation, locking, and line-clearing. Zero React/canvas imports —
// Plan 06-05's TetrisCanvas.tsx drives this purely through the exported
// functions, one tick at a time (mirrors the src/lib/terminal/ kernel-purity
// discipline, applied here to a UI-adjacent module per RESEARCH.md Pattern 2).

const GRID_WIDTH = 10;

export type Grid = number[][];

export const PIECE_TYPES = ["I", "O", "T", "S", "Z", "J", "L"] as const;
export type PieceType = (typeof PIECE_TYPES)[number];

export interface Piece {
  type: PieceType;
  rotationIndex: number;
  row: number;
  col: number;
}

// Spawn-orientation shape for each piece, cropped to its minimal bounding
// box (no all-empty rows/columns — required so every rotation state also
// has a filled cell in every row of its own bounding box). Rotation states
// are derived from these below rather than hand-authored, so there is
// exactly one source of truth per piece shape.
const BASE_SHAPES: Record<PieceType, number[][]> = {
  I: [[1, 1, 1, 1]],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
  ],
};

// Generalized to R x C (not just square) so a tightly-cropped, non-square
// bounding box (e.g. I's 1x4, T/S/Z/J/L's 2x3) rotates into a correctly
// re-cropped C x R result with no re-padding needed.
function rotateMatrixCW(matrix: number[][]): number[][] {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const rotated: number[][] = Array.from({ length: cols }, () => new Array<number>(rows).fill(0));
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      rotated[col][rows - 1 - row] = matrix[row][col];
    }
  }
  return rotated;
}

// 4 rotation states for every piece (I/S/Z/J/L/T truly cycle through 4
// distinct or repeating orientations; O's all-filled square rotates into
// itself every time, which is what naturally produces the "1 effective
// state repeated" behavior without special-casing it here).
function buildRotationStates(base: number[][]): number[][][] {
  const states: number[][][] = [base];
  let current = base;
  for (let i = 1; i < 4; i++) {
    current = rotateMatrixCW(current);
    states.push(current);
  }
  return states;
}

export const PIECE_SHAPES: Record<PieceType, number[][][]> = PIECE_TYPES.reduce(
  (shapes, type) => {
    shapes[type] = buildRotationStates(BASE_SHAPES[type]);
    return shapes;
  },
  // Populated synchronously by the reduce above before any read — narrower
  // than `any`, and the invariant (every PieceType gets an entry) holds
  // because PIECE_TYPES is the exact key set being iterated.
  {} as Record<PieceType, number[][][]>,
);

export function createEmptyGrid(width: number, height: number): Grid {
  return Array.from({ length: height }, () => new Array<number>(width).fill(0));
}

export function spawnPiece(type: PieceType): Piece {
  const width = BASE_SHAPES[type][0].length;
  const col = Math.floor((GRID_WIDTH - width) / 2);
  return { type, rotationIndex: 0, row: 0, col };
}

export function collides(grid: Grid, piece: Piece): boolean {
  const shape = PIECE_SHAPES[piece.type][piece.rotationIndex];
  const height = grid.length;
  const width = grid[0]?.length ?? 0;

  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c] === 0) continue;
      const row = piece.row + r;
      const col = piece.col + c;
      if (col < 0 || col >= width || row >= height) return true;
      if (row < 0) continue; // above the visible board — allowed spawn buffer
      if (grid[row][col] !== 0) return true;
    }
  }
  return false;
}

export function rotatePiece(piece: Piece): Piece {
  const stateCount = PIECE_SHAPES[piece.type].length;
  return { ...piece, rotationIndex: (piece.rotationIndex + 1) % stateCount };
}

export function lockPiece(grid: Grid, piece: Piece): Grid {
  const next = grid.map((row) => [...row]);
  const shape = PIECE_SHAPES[piece.type][piece.rotationIndex];
  const colorId = PIECE_TYPES.indexOf(piece.type) + 1;

  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c] === 0) continue;
      const row = piece.row + r;
      const col = piece.col + c;
      if (row >= 0 && row < next.length && col >= 0 && col < next[0].length) {
        next[row][col] = colorId;
      }
    }
  }
  return next;
}

export function clearFullLines(grid: Grid): { grid: Grid; cleared: number } {
  const width = grid[0]?.length ?? 0;
  const remainingRows = grid.filter((row) => row.some((cell) => cell === 0));
  const cleared = grid.length - remainingRows.length;
  const emptyRows = Array.from({ length: cleared }, () => new Array<number>(width).fill(0));
  return { grid: [...emptyRows, ...remainingRows.map((row) => [...row])], cleared };
}
