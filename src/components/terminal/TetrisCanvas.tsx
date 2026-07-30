// Self-contained canvas + rAF loop for the `tetris` panel (PANEL-02) — mounts
// Plan 06-04's pure tetrisGameStep.ts state machine (spawn -> target -> move
// -> drop -> lock -> clear -> respawn, with automatic top-out reset). All
// per-frame mutable state lives in refs (RESEARCH.md Pattern 1, same
// discipline as CmatrixCanvas.tsx) so the game loop never touches
// useState/dispatch — TerminalState/TerminalOutput never re-render because
// of a Tetris tick (PANEL-06). This file contains zero game logic of its
// own: PIECE_SHAPES/PIECE_TYPES are imported from tetrisEngine.ts strictly
// as read-only lookup tables for painting the active piece, never mutated
// or used to decide movement/collision/scoring — that all happens inside
// stepGame().
import { useEffect, useRef } from "react";
import { initGameStep, stepGame, type GameStepState } from "./tetrisGameStep";
import { PIECE_SHAPES, PIECE_TYPES } from "./tetrisEngine";
import { computeCellSize } from "./computeCellSize";

// Logical game-step rate: throttles stepGame() calls to ~10/sec regardless
// of display refresh rate. Painting still happens every rAF frame (smoother
// visually, and required since requestAnimationFrame's timestamp argument
// must be read every frame to do this throttling at all).
const STEP_INTERVAL_MS = 100;

// Fixed colorId (1-7, PIECE_TYPES.indexOf(type) + 1, per tetrisEngine.ts's
// lockPiece) -> Tokyo Night hex mapping (06-UI-SPEC.md Color section).
// Index 0 is unused padding (a grid cell value of 0 means empty and is
// never painted). Reuses the existing 7-hex palette, no new colors
// introduced — --color-dim doubles as both the L-piece color and the
// optional grid-line color below, exactly as the palette table intends.
const PIECE_COLORS: readonly string[] = [
  "", // unused — 0 means empty cell
  "#7aa2f7", // I — --color-blue
  "#bb9af7", // O — --color-purple
  "#7dcfff", // T — --color-cyan
  "#9ece6a", // S — --color-green
  "#f7768e", // Z — --color-red
  "#c0caf5", // J — --color-fg
  "#565f89", // L — --color-dim
];

const BOARD_BG = "#1a1b26"; // --color-bg, matches .panel-canvas's existing fill treatment
const GRID_LINE_COLOR = "#565f89"; // --color-dim

// The only function allowed to touch the Canvas 2D API — paints the locked
// grid, the active piece on top, and thin grid lines. Reads GameStepState
// as produced by stepGame(); never mutates it.
function paintBoard(
  ctx: CanvasRenderingContext2D,
  state: GameStepState,
  width: number,
  height: number,
): void {
  const gridHeight = state.grid.length;
  const gridWidth = state.grid[0]?.length ?? 0;
  if (gridWidth === 0 || gridHeight === 0) return;

  const cellSize = computeCellSize(width, height, gridWidth, gridHeight);
  const offsetX = (width - cellSize * gridWidth) / 2;
  const offsetY = (height - cellSize * gridHeight) / 2;

  ctx.fillStyle = BOARD_BG;
  ctx.fillRect(0, 0, width, height);

  for (let row = 0; row < gridHeight; row++) {
    for (let col = 0; col < gridWidth; col++) {
      const colorId = state.grid[row][col];
      if (colorId === 0) continue;
      ctx.fillStyle = PIECE_COLORS[colorId] ?? BOARD_BG;
      ctx.fillRect(offsetX + col * cellSize, offsetY + row * cellSize, cellSize, cellSize);
    }
  }

  const { activePiece } = state;
  const shape = PIECE_SHAPES[activePiece.type][activePiece.rotationIndex];
  const colorId = PIECE_TYPES.indexOf(activePiece.type) + 1;
  ctx.fillStyle = PIECE_COLORS[colorId] ?? BOARD_BG;
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c] === 0) continue;
      const row = activePiece.row + r;
      const col = activePiece.col + c;
      if (row < 0 || row >= gridHeight || col < 0 || col >= gridWidth) continue; // spawn buffer above the visible board
      ctx.fillRect(offsetX + col * cellSize, offsetY + row * cellSize, cellSize, cellSize);
    }
  }

  ctx.strokeStyle = GRID_LINE_COLOR;
  ctx.lineWidth = 1;
  for (let col = 0; col <= gridWidth; col++) {
    ctx.beginPath();
    ctx.moveTo(offsetX + col * cellSize, offsetY);
    ctx.lineTo(offsetX + col * cellSize, offsetY + cellSize * gridHeight);
    ctx.stroke();
  }
  for (let row = 0; row <= gridHeight; row++) {
    ctx.beginPath();
    ctx.moveTo(offsetX, offsetY + row * cellSize);
    ctx.lineTo(offsetX + cellSize * gridWidth, offsetY + row * cellSize);
    ctx.stroke();
  }
}

export default function TetrisCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameStepState | null>(null);
  const rafId = useRef<number>(0);
  const lastStepRef = useRef<number>(0);

  // Empty deps — this effect must run exactly once per mount (same
  // Anti-Pattern warning as CmatrixCanvas.tsx: restarting on prop/state
  // changes would leak a second concurrent loop).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // HiDPI sizing (Pitfall 5), identical to CmatrixCanvas.tsx's pattern —
    // applied before the first paint.
    canvas.width = canvas.clientWidth * window.devicePixelRatio;
    canvas.height = canvas.clientHeight * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    stateRef.current = initGameStep();

    function frame(timestamp: number) {
      if (!stateRef.current) return;
      // Non-null assertions: `canvas`/`ctx` are guaranteed non-null by the
      // early returns above — TS's control-flow narrowing doesn't carry
      // into a nested function declaration (same rationale as
      // CmatrixCanvas.tsx's identical comment).
      if (timestamp - lastStepRef.current >= STEP_INTERVAL_MS) {
        stateRef.current = stepGame(stateRef.current);
        lastStepRef.current = timestamp;
      }
      paintBoard(ctx!, stateRef.current, canvas!.clientWidth, canvas!.clientHeight);
      rafId.current = requestAnimationFrame(frame);
    }
    rafId.current = requestAnimationFrame(frame);

    // Mandatory (Pitfall 4): without this, closing the panel or switching
    // to `cmatrix` leaves an orphaned rAF loop running.
    return () => cancelAnimationFrame(rafId.current);
  }, []);

  return <canvas ref={canvasRef} className="panel-canvas" />;
}
