// Pure, DOM-free matrix-rain engine for the `cmatrix` panel (PANEL-01).
// Column tick/reset logic lives here so it's fully unit-testable under
// plain Vitest/Node — the only function allowed to touch the Canvas 2D
// API is paintMatrixRain, kept separate so the rest of this file never
// imports react or any canvas/DOM type (estructura.md kernel-purity
// discipline, applied here to this UI-adjacent-but-still-pure module).

// Reset-probability threshold. RESEARCH.md Pattern 3's literal example
// resets when `Math.random() > 0.975` (rng HIGH triggers reset), but
// 06-03-PLAN.md's <behavior> block explicitly requires the opposite
// direction for testability: a fixed rng that always returns 0 (LOW) must
// trigger reset for every past-bottom column, and a fixed rng that always
// returns 1 (HIGH) must never trigger reset. Expressing the same 2.5% rare
// -reset probability from research as `rng() < RESET_PROBABILITY` satisfies
// both: real `Math.random()` (range [0,1)) still resets ~2.5% of the time
// once a column is past the bottom, and the directionality matches the
// plan's explicit, literal test cases.
const RESET_PROBABILITY = 0.025;

// Small, readable charset — mix of katakana-ish glyphs and digits reads as
// "matrix rain" without needing a real font/glyph audit for this decorative
// panel.
const DEFAULT_CHARSET = "01アイウエオカキクケコサシスセソタチツテト";

export interface MatrixRainState {
  columns: number[];
  columnCount: number;
  charset: string;
}

// D-02: mobile's full-view panel replacement gives the rain a narrow but
// tall viewport where the desktop font size reads as a few oversized
// glyphs — a smaller mobile font size packs in more/denser columns so the
// effect still reads as "rain" rather than a handful of giant characters.
export const DESKTOP_FONT_SIZE = 16;
export const MOBILE_FONT_SIZE = 10;

export function computeFontSize(isMobile: boolean): number {
  return isMobile ? MOBILE_FONT_SIZE : DESKTOP_FONT_SIZE;
}

// Computes column count from canvas width / fontSize and seeds each
// column's starting row. A small stagger (column index modulo a handful of
// rows) is used instead of a bare `0` for every column so the very first
// frames don't paint one flat horizontal line — deterministic seeding is
// not required here, only tickMatrixRain's reset logic needs injectable
// randomness for testability.
export function createMatrixRainState(
  canvasWidth: number,
  canvasHeight: number,
  fontSize: number,
): MatrixRainState {
  const columnCount = Math.floor(canvasWidth / fontSize);
  const columns = Array.from({ length: columnCount }, (_, i) => i % 5);
  return { columns, columnCount, charset: DEFAULT_CHARSET };
}

// Mutates state.columns in place: increments every column's row by 1, and
// resets a column to row 0 once it has passed canvasHeightInRows AND rng()
// rolls below RESET_PROBABILITY (see that constant's comment for the
// direction rationale). Never mutates canvasHeightInRows or rng, never
// throws for any non-negative columns.length (including 0 — the for-loop
// below simply doesn't iterate).
export function tickMatrixRain(
  state: MatrixRainState,
  canvasHeightInRows: number,
  rng: () => number = Math.random,
): void {
  for (let i = 0; i < state.columns.length; i++) {
    const nextRow = state.columns[i]! + 1;
    if (nextRow > canvasHeightInRows && rng() < RESET_PROBABILITY) {
      state.columns[i] = 0;
    } else {
      state.columns[i] = nextRow;
    }
  }
}

// The one function allowed to touch the Canvas 2D API. Low-alpha fill over
// the whole canvas (not clearRect) produces the fading trail per RESEARCH.md
// Pattern 3 — --color-bg's hex (#1a1b26) at low alpha, hardcoded here since
// CSS custom properties aren't readable from a raw canvas fill string. The
// dominant fill color is Tokyo Night green (D-04) for the trailing body;
// the brighter --color-fg head glyph is a Claude's-discretion embellishment
// on top, as long as the dominant visible tone reads as green.
export const MATRIX_GREEN = "#9ece6a";
const HEAD_COLOR = "#c0caf5";
const CANVAS_BG_FADE = "rgba(26, 27, 38, 0.08)";

export function paintMatrixRain(ctx: CanvasRenderingContext2D, state: MatrixRainState, fontSize: number): void {
  const canvas = ctx.canvas;
  ctx.fillStyle = CANVAS_BG_FADE;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.font = `${fontSize}px "JetBrains Mono", monospace`;

  for (let i = 0; i < state.columns.length; i++) {
    const char = state.charset[Math.floor(Math.random() * state.charset.length)];
    const x = i * fontSize;
    const y = state.columns[i]! * fontSize;
    // Head glyph brighter, dominant tone stays green (D-04).
    ctx.fillStyle = HEAD_COLOR;
    ctx.fillText(char ?? "0", x, y);
    ctx.fillStyle = MATRIX_GREEN;
    ctx.fillText(char ?? "0", x, y - fontSize);
  }
}
