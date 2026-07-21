// Single shared mobile/desktop detection hook (D-03). Previously TerminalInput.tsx
// ran this exact matchMedia check inline, only for its autofocus guard — this
// plan (05-02) needs the same signal for the ChipBar's mobile-only render gate,
// so the check is extracted here as the one source of truth rather than
// duplicated a second time.
//
// "Desktop" is defined as a real hover+fine-pointer capable device (a mouse),
// not by viewport width — a touchscreen laptop with a small window is still
// "mobile" for autofocus/chip-bar purposes, and a large touch tablet with a
// mouse attached is still "desktop". matchMedia's "change" event keeps this
// live across rotation or a devtools-emulation toggle without a page reload.
import { useEffect, useState } from "react";

function computeIsMobile(): boolean {
  if (typeof window === "undefined") return false;
  return !window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(computeIsMobile);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(hover: hover) and (pointer: fine)");
    function onChange() {
      setIsMobile(!mql.matches);
    }
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isMobile;
}
