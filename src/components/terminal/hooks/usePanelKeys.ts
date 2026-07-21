// Binds the panel's own keydown listener (q/Esc close) while the panel is
// mounted. Mirrors usePagerKeys.ts's exact enabled-gate structure: when
// `enabled` is false, the effect returns before ever calling
// document.addEventListener — no listener exists at all (Pitfall 3).
import { useEffect } from "react";
import { mapKeyToPanelAction } from "../panelKeyMapping";

export interface PanelKeyHandlers {
  onClose: () => void;
}

export function usePanelKeys(handlers: PanelKeyHandlers, enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;

    function onKeyDown(e: KeyboardEvent) {
      const action = mapKeyToPanelAction(e.key);
      if (action === null) return;
      e.preventDefault();
      switch (action) {
        case "close":
          handlers.onClose();
          break;
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [enabled, handlers]);
}
