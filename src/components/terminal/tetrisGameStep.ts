// Single pure game-step state machine tying tetrisEngine.ts and tetrisBot.ts
// together: spawn -> bot targets -> move -> drop -> lock -> clear -> respawn,
// with automatic reset on top-out (D-02) and zero input handling (D-03).
// Plan 06-05's TetrisCanvas.tsx calls stepGame() once per animation tick and
// renders whatever state comes back — no game logic of its own.
import {
  PIECE_TYPES,
  clearFullLines,
  collides,
  createEmptyGrid,
  lockPiece,
  rotatePiece,
  spawnPiece,
  type Grid,
  type Piece,
  type PieceType,
} from "./tetrisEngine";
import { pickBestPlacement } from "./tetrisBot";

const GRID_WIDTH = 10;
const GRID_HEIGHT = 20;

export interface GameStepState {
  grid: Grid;
  activePiece: Piece;
  target: { rotationIndex: number; column: number };
  phase: "targeting" | "falling";
}

function randomPieceType(): PieceType {
  return PIECE_TYPES[Math.floor(Math.random() * PIECE_TYPES.length)];
}

export function initGameStep(): GameStepState {
  const grid = createEmptyGrid(GRID_WIDTH, GRID_HEIGHT);
  const activePiece = spawnPiece(randomPieceType());
  const target = pickBestPlacement(grid, activePiece.type);
  return { grid, activePiece, target, phase: "targeting" };
}

export function stepGame(state: GameStepState): GameStepState {
  const { grid, activePiece, target, phase } = state;

  if (phase === "targeting") {
    if (activePiece.rotationIndex !== target.rotationIndex) {
      return { ...state, activePiece: rotatePiece(activePiece) };
    }
    if (activePiece.col !== target.column) {
      const direction = target.column > activePiece.col ? 1 : -1;
      return { ...state, activePiece: { ...activePiece, col: activePiece.col + direction } };
    }
    return { ...state, phase: "falling" };
  }

  // phase === "falling"
  const dropped: Piece = { ...activePiece, row: activePiece.row + 1 };
  if (!collides(grid, dropped)) {
    return { ...state, activePiece: dropped };
  }

  const locked = lockPiece(grid, activePiece);
  const { grid: clearedGrid } = clearFullLines(locked);
  const nextType = randomPieceType();
  const nextPiece = spawnPiece(nextType);

  if (collides(clearedGrid, nextPiece)) {
    // Top-out (D-02): the board is never left in a paused/frozen state —
    // restart immediately with a brand-new, completely empty board.
    return initGameStep();
  }

  return {
    grid: clearedGrid,
    activePiece: nextPiece,
    target: pickBestPlacement(clearedGrid, nextType),
    phase: "targeting",
  };
}
