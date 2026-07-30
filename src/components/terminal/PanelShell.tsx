// The panel-shell overlay wrapping cmatrix/tetris (D-10) — desktop renders
// as the right-hand 45% pane of a 55/45 split (Terminal.tsx owns the
// left/right layout), mobile renders as a full-view replacement of the
// terminal. Real content (the actual matrix rain / tetris game) is Phase
// 6's job; this plan only builds the shell mechanic around a locked
// placeholder body.
import { useEffect, useMemo, useRef } from "react";
import type { PanelData } from "./hooks/terminalReducer";
import { usePanelKeys } from "./hooks/usePanelKeys";
import { useIsMobile } from "./hooks/useIsMobile";
import { computeSwipeClose } from "./computeSwipeClose";
import CmatrixCanvas from "./CmatrixCanvas";

// Locked verbatim from 05-UI-SPEC.md's Copywriting Contract — do not
// paraphrase. `cmatrix`'s entry is gone: Plan 06-03 replaces it with a real
// <CmatrixCanvas/> render below. `tetris` stays a placeholder until Plan
// 06-05 replaces it with the real self-playing bot.
const PLACEHOLDER_BODY: Record<"tetris", string> = {
  tetris: "tetris: el juego real llega en la Fase 6, todavia no hay nada que ver aqui",
};

export default function PanelShell({
  state,
  onClose,
}: {
  state: PanelData;
  onClose: () => void;
}) {
  const isMobile = useIsMobile();
  const containerRef = useRef<HTMLDivElement>(null);

  // PanelShell only ever mounts while a panel IS open (Terminal.tsx
  // conditionally renders it), so its own key handler is always enabled
  // from its own perspective — mirrors Pager.tsx's identical usePagerKeys
  // call.
  //
  // WR-03: `{ onClose }` is memoized (not a fresh object literal on every
  // render) so usePanelKeys's effect — which depends on `[enabled,
  // handlers]` — only tears down/re-adds its document listener when `onClose`
  // itself actually changes, not on every PanelShell re-render. Depends on
  // `onClose` (now stable itself, see useTerminal.ts's WR-03 fix) so this
  // object is only recreated when the underlying handler genuinely changes.
  const panelKeyHandlers = useMemo(() => ({ onClose }), [onClose]);
  usePanelKeys(panelKeyHandlers, true);

  // D-10: keyboard focus jumps to the panel automatically on desktop open
  // (mobile has no keyboard-focus concept to jump, so this is a no-op
  // there).
  useEffect(() => {
    if (!isMobile) containerRef.current?.focus();
  }, [isMobile]);

  // Native (non-React) touch listeners for the mobile swipe-down-to-close
  // gesture — RESEARCH.md Pattern 5/Pitfall 4: React's JSX onTouchMove prop
  // is passive by default, so preventDefault() silently no-ops inside it.
  // Attaching directly via addEventListener lets touchmove opt out of
  // passive mode so preventDefault() actually suppresses the browser's
  // pull-to-refresh gesture while swiping inside the panel.
  // WR-03: startY lives in a ref (not a `let` local to the effect body) so
  // an in-progress gesture survives this effect being torn down and
  // re-attached mid-swipe. Before this fix, any parent re-render between a
  // touchstart and the following touchmove (plausible any time other
  // terminal state changes while the panel is open) would tear down and
  // recreate the effect, resetting startY to 0 — the very next touchmove
  // would then compute computeSwipeClose(0, currentY), which is true for
  // almost any on-screen currentY, closing the panel on an ordinary partial
  // swipe or even a near-stationary touch move. `onClose` is stable now (see
  // useTerminal.ts's WR-03 fix), so this effect no longer re-runs on every
  // render in practice either — the ref is extra insurance against any
  // future regression of that stability.
  const startYRef = useRef(0);

  useEffect(() => {
    const el = containerRef.current;
    if (el === null) return;

    function onTouchStart(e: TouchEvent) {
      startYRef.current = e.touches[0]?.clientY ?? 0;
    }

    function onTouchMove(e: TouchEvent) {
      const currentY = e.touches[0]?.clientY ?? 0;
      e.preventDefault();
      if (computeSwipeClose(startYRef.current, currentY)) onClose();
    }

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
    };
  }, [onClose]);

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      onMouseEnter={() => containerRef.current?.focus()}
      className={isMobile ? "panel-shell panel-shell--mobile" : "panel-shell"}
    >
      <div className="panel-shell-header">{state.panelType}</div>
      <div className="panel-shell-body">
        {state.panelType === "cmatrix" ? <CmatrixCanvas /> : PLACEHOLDER_BODY.tetris}
      </div>
      {isMobile && (
        <button
          type="button"
          className="panel-shell-close"
          onClick={onClose}
          aria-label="Cerrar panel"
        >
          {"✕"}
        </button>
      )}
    </div>
  );
}
