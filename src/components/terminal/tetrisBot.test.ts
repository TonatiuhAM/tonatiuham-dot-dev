import { describe, expect, it } from "vitest";
import { collides, createEmptyGrid, type Grid } from "./tetrisEngine";
import {
  aggregateHeight,
  bumpiness,
  countHoles,
  pickBestPlacement,
  scoreGrid,
  simulateDrop,
} from "./tetrisBot";

function fillColumnFromBottom(grid: Grid, col: number, height: number): void {
  const rows = grid.length;
  for (let row = rows - height; row < rows; row++) {
    grid[row][col] = 1;
  }
}

describe("aggregateHeight / countHoles / bumpiness", () => {
  it("sums per-column heights measured from the first filled cell down to the floor", () => {
    const grid = createEmptyGrid(10, 20);
    fillColumnFromBottom(grid, 0, 3);
    fillColumnFromBottom(grid, 1, 5);
    expect(aggregateHeight(grid)).toBe(8);
  });

  it("counts an empty cell as a hole only if a filled cell sits above it in the same column", () => {
    const grid = createEmptyGrid(10, 20);
    grid[15][0] = 1; // filled cell, rows 16-19 in column 0 stay empty underneath
    expect(countHoles(grid)).toBe(4);
  });

  it("sums absolute height differences between every pair of adjacent columns", () => {
    const grid = createEmptyGrid(10, 20);
    fillColumnFromBottom(grid, 0, 2);
    fillColumnFromBottom(grid, 1, 5);
    // |2-5| (cols 0-1) + |5-0| (cols 1-2, col 2 is empty) + 0s for the rest
    expect(bumpiness(grid)).toBe(8);
  });
});

describe("scoreGrid", () => {
  it("scores a grid with more holes lower than an otherwise-identical grid with fewer holes", () => {
    const gridWithHoles = createEmptyGrid(10, 20);
    gridWithHoles[15][0] = 1; // height 5, 4 holes underneath

    const gridWithoutHoles = createEmptyGrid(10, 20);
    fillColumnFromBottom(gridWithoutHoles, 0, 5); // same height, filled solid, 0 holes

    expect(scoreGrid(gridWithHoles)).toBeLessThan(scoreGrid(gridWithoutHoles));
  });

  it("scores a bumpier grid lower than an otherwise-identical flatter grid (same aggregate height)", () => {
    const flatGrid = createEmptyGrid(10, 20);
    fillColumnFromBottom(flatGrid, 0, 3);
    fillColumnFromBottom(flatGrid, 1, 3);

    const bumpyGrid = createEmptyGrid(10, 20);
    fillColumnFromBottom(bumpyGrid, 0, 1);
    fillColumnFromBottom(bumpyGrid, 1, 5);

    expect(aggregateHeight(flatGrid)).toBe(aggregateHeight(bumpyGrid));
    expect(scoreGrid(flatGrid)).toBeGreaterThan(scoreGrid(bumpyGrid));
  });

  it("scores a grid with a complete line higher than an otherwise-equivalent grid with none", () => {
    const gridWithFullRow = createEmptyGrid(10, 20);
    gridWithFullRow[19] = new Array(10).fill(1);

    const gridWithoutFullRow = createEmptyGrid(10, 20);
    gridWithoutFullRow[19] = new Array(10).fill(1);
    gridWithoutFullRow[19][9] = 0; // one gap — no longer a complete line

    expect(scoreGrid(gridWithFullRow)).toBeGreaterThan(scoreGrid(gridWithoutFullRow));
  });
});

describe("pickBestPlacement", () => {
  const fixtures: { name: string; grid: Grid }[] = [
    { name: "empty grid", grid: createEmptyGrid(10, 20) },
    {
      name: "grid with an uneven floor",
      grid: (() => {
        const grid = createEmptyGrid(10, 20);
        fillColumnFromBottom(grid, 0, 2);
        fillColumnFromBottom(grid, 3, 6);
        fillColumnFromBottom(grid, 7, 1);
        return grid;
      })(),
    },
    {
      name: "grid with an existing hole",
      grid: (() => {
        const grid = createEmptyGrid(10, 20);
        grid[15][5] = 1;
        fillColumnFromBottom(grid, 2, 4);
        return grid;
      })(),
    },
  ];

  it.each(fixtures)(
    "returns a legal, collision-free placement for the $name fixture",
    ({ grid }) => {
      for (const pieceType of ["I", "O", "T", "S", "Z", "J", "L"] as const) {
        const placement = pickBestPlacement(grid, pieceType);
        const piece = {
          type: pieceType,
          rotationIndex: placement.rotationIndex,
          row: 0,
          col: placement.column,
        };
        expect(collides(grid, piece)).toBe(false);
      }
    },
  );

  it("prefers filling a single-column notch over leaving holes with a horizontal I piece", () => {
    const grid = createEmptyGrid(10, 20);
    for (let col = 0; col <= 8; col++) {
      fillColumnFromBottom(grid, col, 5);
    }
    // column 9 stays completely empty — a 1-wide notch down to the floor

    const placement = pickBestPlacement(grid, "I");
    const chosen = simulateDrop(grid, "I", placement.rotationIndex, placement.column);
    expect(chosen).not.toBeNull();
    expect(countHoles(chosen!.grid)).toBe(0);

    const horizontalAlternative = simulateDrop(grid, "I", 0, 0); // flat on top of columns 0-3
    expect(horizontalAlternative).not.toBeNull();
    expect(scoreGrid(chosen!.grid)).toBeGreaterThan(scoreGrid(horizontalAlternative!.grid));
  });
});
