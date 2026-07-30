// Self-contained canvas + rAF loop for the `cmatrix` panel (PANEL-01).
// All per-frame mutable state lives in refs (RESEARCH.md Pattern 1) so the
// game loop never touches useState/dispatch — TerminalState/TerminalOutput
// never re-render because of an animation tick.
import { useEffect, useRef } from "react";
import { createMatrixRainState, paintMatrixRain, tickMatrixRain, type MatrixRainState } from "./matrixRain";

// Matches typical terminal-line sizing.
const FONT_SIZE = 16;

export default function CmatrixCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<MatrixRainState | null>(null);
  const rafId = useRef<number>(0);

  // Empty deps — this effect must run exactly once per mount (Anti-Pattern
  // warning in RESEARCH.md: restarting on prop/state changes would leak a
  // second concurrent loop).
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // HiDPI sizing (Pitfall 5) BEFORE creating the rain state, so the state
    // is derived from the actual painted pixel dimensions.
    canvas.width = canvas.clientWidth * window.devicePixelRatio;
    canvas.height = canvas.clientHeight * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    stateRef.current = createMatrixRainState(canvas.clientWidth, canvas.clientHeight, FONT_SIZE);

    function frame() {
      if (!stateRef.current) return;
      // Non-null assertions: `canvas`/`ctx` are guaranteed non-null by the
      // early returns above — TS's control-flow narrowing doesn't carry
      // into a nested function declaration that could in principle be
      // invoked independently of this closure's creation context.
      tickMatrixRain(stateRef.current, Math.floor(canvas!.clientHeight / FONT_SIZE));
      paintMatrixRain(ctx!, stateRef.current, FONT_SIZE);
      rafId.current = requestAnimationFrame(frame);
    }
    rafId.current = requestAnimationFrame(frame);

    // Mandatory (Pitfall 4): without this, closing the panel or switching
    // to `tetris` leaves an orphaned rAF loop running.
    return () => cancelAnimationFrame(rafId.current);
  }, []);

  return <canvas ref={canvasRef} className="panel-canvas" />;
}
