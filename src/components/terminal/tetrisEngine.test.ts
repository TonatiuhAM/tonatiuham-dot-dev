import { describe, expect, it } from "vitest";
import {
  PIECE_TYPES,
  PIECE_SHAPES,
  clearFullLines,
  collides,
  createEmptyGrid,
  lockPiece,
  rotatePiece,
  spawnPiece,
  type Grid,
} from "./tetrisEngine";

describe("createEmptyGrid", () => {
  it("returns a 20x10 grid where every cell is empty", () => {
    const grid = createEmptyGrid(10, 20);
    expect(grid.length).toBe(20);
    for (const row of grid) {
      expect(row.length).toBe(10);
      expect(row.every((cell) => cell === 0)).toBe(true);
    }
  });
});

describe("spawnPiece", () => {
  it.each(PIECE_TYPES)("spawns a %s piece with a filled cell in every row of its bounding box", (type) => {
    const piece = spawnPiece(type);
    const shape = PIECE_SHAPES[type][piece.rotationIndex];
    for (const row of shape) {
      expect(row.some((cell) => cell !== 0)).toBe(true);
    }
  });

  it("positions the piece at the top-center of a 10-wide grid", () => {
    const piece = spawnPiece("T");
    expect(piece.row).toBe(0);
    expect(piece.col).toBeGreaterThanOrEqual(0);
    expect(piece.col).toBeLessThan(10);
  });
});

describe("PIECE_SHAPES", () => {
  it("defines a non-empty entry for all 7 piece types", () => {
    for (const type of PIECE_TYPES) {
      expect(PIECE_SHAPES[type].length).toBeGreaterThan(0);
      expect(PIECE_SHAPES[type][0].length).toBeGreaterThan(0);
    }
  });
});

describe("collides", () => {
  it("returns false for a freshly spawned piece on an empty grid", () => {
    const grid = createEmptyGrid(10, 20);
    const piece = spawnPiece("T");
    expect(collides(grid, piece)).toBe(false);
  });

  it("returns true when the piece would land outside the grid bounds", () => {
    const grid = createEmptyGrid(10, 20);
    const piece = spawnPiece("O");
    expect(collides(grid, { ...piece, col: -1 })).toBe(true);
    expect(collides(grid, { ...piece, col: 9 })).toBe(true);
    expect(collides(grid, { ...piece, row: 19 })).toBe(true);
  });

  it("returns true when the piece overlaps an already-filled grid cell", () => {
    const grid = createEmptyGrid(10, 20);
    grid[0][4] = 1;
    const piece = spawnPiece("O");
    expect(collides(grid, { ...piece, col: 4 })).toBe(true);
  });
});

describe("rotatePiece", () => {
  it.each(PIECE_TYPES.filter((type) => type !== "O"))(
    "returns a different shape matrix for %s",
    (type) => {
      const piece = spawnPiece(type);
      const rotated = rotatePiece(piece);
      expect(PIECE_SHAPES[type][rotated.rotationIndex]).not.toEqual(
        PIECE_SHAPES[type][piece.rotationIndex],
      );
    },
  );

  it("returns an unchanged shape for O (rotationally symmetric)", () => {
    const piece = spawnPiece("O");
    const rotated = rotatePiece(piece);
    expect(PIECE_SHAPES.O[rotated.rotationIndex]).toEqual(PIECE_SHAPES.O[piece.rotationIndex]);
  });
});

describe("lockPiece", () => {
  it("returns a new grid without mutating the input", () => {
    const grid = createEmptyGrid(10, 20);
    const originalSnapshot = grid.map((row) => [...row]);
    const piece = spawnPiece("O");

    const locked = lockPiece(grid, piece);

    expect(grid).toEqual(originalSnapshot);
    expect(locked).not.toBe(grid);
    expect(locked.some((row) => row.some((cell) => cell !== 0))).toBe(true);
  });

  it("merges the piece's filled cells into the grid at its current position", () => {
    const grid = createEmptyGrid(10, 20);
    const piece = spawnPiece("O");
    const locked = lockPiece(grid, piece);
    expect(locked[0][piece.col]).not.toBe(0);
    expect(locked[0][piece.col + 1]).not.toBe(0);
    expect(locked[1][piece.col]).not.toBe(0);
    expect(locked[1][piece.col + 1]).not.toBe(0);
  });
});

describe("clearFullLines", () => {
  function makeGrid(rows: number[][]): Grid {
    return rows.map((row) => [...row]);
  }

  it("returns cleared: 0 and an unchanged grid when no rows are full", () => {
    const grid = createEmptyGrid(10, 20);
    grid[19][0] = 1;
    const originalSnapshot = grid.map((row) => [...row]);

    const result = clearFullLines(grid);

    expect(result.cleared).toBe(0);
    expect(result.grid).toEqual(originalSnapshot);
    expect(grid).toEqual(originalSnapshot);
  });

  it("does not mutate the input grid", () => {
    const grid = createEmptyGrid(10, 20);
    grid[19] = new Array(10).fill(1);
    const originalSnapshot = grid.map((row) => [...row]);

    clearFullLines(grid);

    expect(grid).toEqual(originalSnapshot);
  });

  it("removes exactly 2 full rows and prepends 2 empty rows at the top", () => {
    const rows = Array.from({ length: 20 }, (_, i) =>
      i === 17 || i === 18 ? new Array(10).fill(1) : new Array(10).fill(0),
    );
    rows[19][0] = 1; // one partially-filled row, never cleared
    const grid = makeGrid(rows);

    const result = clearFullLines(grid);

    expect(result.cleared).toBe(2);
    expect(result.grid.length).toBe(20);
    expect(result.grid[0].every((cell) => cell === 0)).toBe(true);
    expect(result.grid[1].every((cell) => cell === 0)).toBe(true);
    expect(result.grid[19][0]).toBe(1);
  });

  it("clears all 20 rows on a completely full grid", () => {
    const grid = createEmptyGrid(10, 20).map((row) => row.map(() => 1));

    const result = clearFullLines(grid);

    expect(result.cleared).toBe(20);
    expect(result.grid.length).toBe(20);
    expect(result.grid.every((row) => row.every((cell) => cell === 0))).toBe(true);
  });
});
