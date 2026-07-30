// Self-contained canvas + rAF loop for the `cmatrix` panel (PANEL-01).
// All per-frame mutable state lives in refs (RESEARCH.md Pattern 1) so the
// game loop never touches useState/dispatch — TerminalState/TerminalOutput
// never re-render because of an animation tick.
import { useEffect, useRef } from "react";
import { computeFontSize, createMatrixRainState, paintMatrixRain, tickMatrixRain, type MatrixRainState } from "./matrixRain";
import { useIsMobile } from "./hooks/useIsMobile";

// D-01: throttles both the logical tick AND the paint to ~16-17/sec, mirroring
// TetrisCanvas.tsx's STEP_INTERVAL_MS/lastStepRef pattern. Unlike
// TetrisCanvas.tsx's paintBoard (a full idempotent redraw safe to call every
// rAF frame), paintMatrixRain's translucent fillRect fade is NOT idempotent —
// repainting on every 60fps frame without a matching tick would keep
// re-darkening the same static frame between logical ticks, producing a
// flicker-to-black-then-flash artifact instead of a smooth slowdown. So both
// calls must live behind the same gate here, not just the tick.
const TICK_INTERVAL_MS = 60;

export default function CmatrixCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<MatrixRainState | null>(null);
  const rafId = useRef<number>(0);
  const lastTickRef = useRef<number>(0);
  const isMobile = useIsMobile();

  // Empty deps — this effect must run exactly once per mount (Anti-Pattern
  // warning in RESEARCH.md: restarting on prop/state changes would leak a
  // second concurrent loop). `isMobile` is read once here (captured at
  // mount), matching this file's and TerminalInput.tsx's existing
  // "captured at mount" convention — no need to re-run the loop if
  // hover/pointer capability changes mid-session.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const fontSize = computeFontSize(isMobile);

    // HiDPI sizing (Pitfall 5) BEFORE creating the rain state, so the state
    // is derived from the actual painted pixel dimensions.
    canvas.width = canvas.clientWidth * window.devicePixelRatio;
    canvas.height = canvas.clientHeight * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    stateRef.current = createMatrixRainState(canvas.clientWidth, canvas.clientHeight, fontSize);

    function frame(timestamp: number) {
      if (!stateRef.current) return;
      // Non-null assertions: `canvas`/`ctx` are guaranteed non-null by the
      // early returns above — TS's control-flow narrowing doesn't carry
      // into a nested function declaration that could in principle be
      // invoked independently of this closure's creation context.
      if (timestamp - lastTickRef.current >= TICK_INTERVAL_MS) {
        tickMatrixRain(stateRef.current, Math.floor(canvas!.clientHeight / fontSize));
        paintMatrixRain(ctx!, stateRef.current, fontSize);
        lastTickRef.current = timestamp;
      }
      rafId.current = requestAnimationFrame(frame);
    }
    rafId.current = requestAnimationFrame(frame);

    // Mandatory (Pitfall 4): without this, closing the panel or switching
    // to `tetris` leaves an orphaned rAF loop running.
    return () => cancelAnimationFrame(rafId.current);
  }, []);

  return <canvas ref={canvasRef} className="panel-canvas" />;
}
