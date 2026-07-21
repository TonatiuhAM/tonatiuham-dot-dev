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
      // CR-01: on desktop, the panel and the terminal's TerminalInput coexist
      // side by side (Terminal.tsx's split view), and nothing in this codebase
      // calls stopPropagation() — so every keydown on the still-focused input
      // also bubbles to this document-level listener. Without this guard,
      // typing an ordinary "q" (e.g. `cat quotes.md`) into the terminal input
      // gets intercepted here as the panel's close shortcut, both suppressing
      // the character (preventDefault) and closing a panel the user never
      // meant to touch. Bail out whenever the event's target is the terminal's
      // own editable input so its keystrokes are never stolen.
      const target = e.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") return;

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
