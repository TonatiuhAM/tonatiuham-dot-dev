// The panel-shell overlay wrapping cmatrix/tetris (D-10) — desktop renders
// as the right-hand 45% pane of a 55/45 split (Terminal.tsx owns the
// left/right layout), mobile renders as a full-view replacement of the
// terminal. Real content (the actual matrix rain / tetris game) is Phase
// 6's job; this plan only builds the shell mechanic around a locked
// placeholder body.
import { useEffect, useRef } from "react";
import type { PanelData } from "./hooks/terminalReducer";
import { usePanelKeys } from "./hooks/usePanelKeys";
import { useIsMobile } from "./hooks/useIsMobile";
import { computeSwipeClose } from "./computeSwipeClose";

// Locked verbatim from 05-UI-SPEC.md's Copywriting Contract — do not
// paraphrase.
const PLACEHOLDER_BODY: Record<"cmatrix" | "tetris", string> = {
  cmatrix: "cmatrix: la lluvia de código real llega en la Fase 6, todavia no hay nada que ver aqui",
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
  usePanelKeys({ onClose }, true);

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
  useEffect(() => {
    const el = containerRef.current;
    if (el === null) return;

    let startY = 0;

    function onTouchStart(e: TouchEvent) {
      startY = e.touches[0]?.clientY ?? 0;
    }

    function onTouchMove(e: TouchEvent) {
      const currentY = e.touches[0]?.clientY ?? 0;
      e.preventDefault();
      if (computeSwipeClose(startY, currentY)) onClose();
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
      <div className="panel-shell-body">{PLACEHOLDER_BODY[state.panelType]}</div>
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
