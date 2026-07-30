import { describe, expect, it } from "vitest";
import { createEmptyGrid, type Piece } from "./tetrisEngine";
import { initGameStep, stepGame, type GameStepState } from "./tetrisGameStep";

describe("initGameStep", () => {
  it("returns an empty grid, a freshly spawned piece, and a bot-computed target", () => {
    const state = initGameStep();
    expect(state.grid.length).toBe(20);
    expect(state.grid.every((row) => row.every((cell) => cell === 0))).toBe(true);
    expect(state.phase).toBe("targeting");
    expect(typeof state.target.rotationIndex).toBe("number");
    expect(typeof state.target.column).toBe("number");
    expect(state.activePiece.row).toBe(0);
  });
});

describe("stepGame", () => {
  it("only ever produces the 'targeting' or 'falling' phase, never a paused/gameover phase", () => {
    let state = initGameStep();
    for (let i = 0; i < 300; i++) {
      state = stepGame(state);
      expect(["targeting", "falling"]).toContain(state.phase);
    }
  });

  it("locks at least one piece into the grid within 300 steps from initGameStep", () => {
    let state = initGameStep();
    let sawLockedCell = false;
    for (let i = 0; i < 300; i++) {
      state = stepGame(state);
      if (state.grid.some((row) => row.some((cell) => cell !== 0))) {
        sawLockedCell = true;
        break;
      }
    }
    expect(sawLockedCell).toBe(true);
  });

  it("never throws across 1000 consecutive transitions from initGameStep", () => {
    expect(() => {
      let state = initGameStep();
      for (let i = 0; i < 1000; i++) {
        state = stepGame(state);
      }
    }).not.toThrow();
  });

  it("resets to a completely empty grid the instant the next spawn would collide (top-out, D-02)", () => {
    // Directly engineer a near-full board: every cell filled except an
    // empty column 9 (so no row is ever fully complete, avoiding any
    // line-clear complications), with the active O piece already resting
    // at the very bottom row so its next downward move is guaranteed to
    // collide out-of-bounds and force an immediate lock.
    const grid = createEmptyGrid(10, 20);
    for (let row = 0; row < 20; row++) {
      for (let col = 0; col < 9; col++) {
        grid[row][col] = 1;
      }
    }
    // Carve out room for the active O piece at its current resting position.
    grid[18][4] = 0;
    grid[18][5] = 0;
    grid[19][4] = 0;
    grid[19][5] = 0;

    const activePiece: Piece = { type: "O", rotationIndex: 0, row: 18, col: 4 };
    const state: GameStepState = {
      grid,
      activePiece,
      target: { rotationIndex: 0, column: 4 },
      phase: "falling",
    };

    const next = stepGame(state);

    expect(next.grid.length).toBe(20);
    expect(next.grid.every((row) => row.every((cell) => cell === 0))).toBe(true);
    expect(next.phase).toBe("targeting");
  });
});
