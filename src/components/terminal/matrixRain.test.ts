import { describe, expect, it, vi } from "vitest";
import {
  computeFontSize,
  createMatrixRainState,
  DESKTOP_FONT_SIZE,
  MATRIX_GREEN,
  MOBILE_FONT_SIZE,
  paintMatrixRain,
  tickMatrixRain,
} from "./matrixRain";

describe("createMatrixRainState", () => {
  it("computes columnCount as floor(canvasWidth / fontSize) and initializes that many columns", () => {
    const state = createMatrixRainState(160, 400, 16);
    expect(state.columnCount).toBe(10);
    expect(state.columns).toHaveLength(10);
  });

  it("initializes every column to a row position >= 0", () => {
    const state = createMatrixRainState(160, 400, 16);
    expect(state.columns.every((row) => row >= 0)).toBe(true);
  });

  it("handles a canvas narrower than one column (columnCount 0) without throwing", () => {
    const state = createMatrixRainState(4, 400, 16);
    expect(state.columnCount).toBe(0);
    expect(state.columns).toHaveLength(0);
  });
});

describe("tickMatrixRain", () => {
  it("advances every column's row by exactly 1 when rng does not trigger a reset", () => {
    const state = createMatrixRainState(32, 400, 16);
    const before = [...state.columns];
    const rng = () => 0.5; // below any reasonable reset threshold
    tickMatrixRain(state, 100, rng);
    state.columns.forEach((row, i) => {
      expect(row).toBe(before[i]! + 1);
    });
  });

  it("resets a column to row 0 once it has passed canvasHeightInRows AND rng() is below the threshold", () => {
    const state = createMatrixRainState(16, 400, 16);
    state.columns[0] = 10; // already past canvasHeightInRows below
    const rngAlwaysZero = () => 0; // below any reasonable threshold
    tickMatrixRain(state, 5, rngAlwaysZero);
    expect(state.columns[0]).toBe(0);
  });

  it("keeps incrementing past the bottom indefinitely when rng() always returns 1 (above threshold)", () => {
    const state = createMatrixRainState(16, 400, 16);
    state.columns[0] = 10;
    const rngAlwaysOne = () => 1;
    tickMatrixRain(state, 5, rngAlwaysOne);
    expect(state.columns[0]).toBe(11);
    tickMatrixRain(state, 5, rngAlwaysOne);
    expect(state.columns[0]).toBe(12);
  });

  it("does not mutate the canvasHeightInRows or rng arguments and never throws for columns.length === 0", () => {
    const state = createMatrixRainState(4, 400, 16);
    const rng = vi.fn(() => 0.5);
    const canvasHeightInRows = 100;
    expect(() => tickMatrixRain(state, canvasHeightInRows, rng)).not.toThrow();
    expect(canvasHeightInRows).toBe(100);
  });
});

describe("computeFontSize", () => {
  it("returns DESKTOP_FONT_SIZE (16) when isMobile is false", () => {
    expect(computeFontSize(false)).toBe(DESKTOP_FONT_SIZE);
    expect(DESKTOP_FONT_SIZE).toBe(16);
  });

  it("returns MOBILE_FONT_SIZE (10) when isMobile is true, so more/denser columns render on a narrow phone viewport", () => {
    expect(computeFontSize(true)).toBe(MOBILE_FONT_SIZE);
    expect(MOBILE_FONT_SIZE).toBe(10);
  });
});

describe("paintMatrixRain", () => {
  it("uses the Tokyo Night green hex as the dominant fill color, never neon-green/cyan", () => {
    expect(MATRIX_GREEN).toBe("#9ece6a");
  });

  it("fills the canvas background and draws text for every column via the 2D context", () => {
    const state = createMatrixRainState(32, 400, 16);
    const fillStyles: string[] = [];
    const fillTextCalls: unknown[] = [];
    const fakeCtx = {
      canvas: { width: 32, height: 400 },
      set fillStyle(value: string) {
        fillStyles.push(value);
      },
      get fillStyle() {
        return fillStyles[fillStyles.length - 1] ?? "";
      },
      font: "",
      fillRect: vi.fn(),
      fillText: (...args: unknown[]) => fillTextCalls.push(args),
    } as unknown as CanvasRenderingContext2D;

    paintMatrixRain(fakeCtx, state, 16);

    expect(fakeCtx.fillRect).toHaveBeenCalledWith(0, 0, 32, 400);
    expect(fillStyles).toContain(MATRIX_GREEN);
    expect(fillTextCalls.length).toBeGreaterThan(0);
  });
});
