// Binds global keyboard shortcuts (Ctrl+L to clear, Ctrl+C to cancel).
//
// UI-02 / T-3-06: when `enabled` is false, the effect returns before ever
// calling document.addEventListener — no listener exists at all (not merely
// a handler that no-ops). This lets a future pager/panel take exclusive key
// handling by passing enabled=false while it is open.
import { useEffect } from "react";

export interface ShortcutHandlers {
  onClear?: () => void;
  onCancel?: () => void;
}

export function useKeyboardShortcuts(handlers: ShortcutHandlers, enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.ctrlKey && e.key === "l") {
        e.preventDefault();
        handlers.onClear?.();
      }
      if (e.ctrlKey && e.key === "c") {
        e.preventDefault();
        handlers.onCancel?.();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [enabled, handlers]);
}
