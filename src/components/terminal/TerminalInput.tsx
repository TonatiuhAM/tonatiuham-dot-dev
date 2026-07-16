// Controlled input field; forwards Enter to the executor.
//
// Desktop-only autofocus (Especificaciones/diseno-general.md "Mobile UX"):
// a real mouse/hover-capable pointer is what "desktop" means here — a
// touchscreen device must never have its virtual keyboard forced open on
// page load, only the CSS caret/cursor-block should be visible until the
// user deliberately taps the input.
import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";

export default function TerminalInput({
  onSubmit,
  historyPrev,
  historyNext,
  inputRef: externalRef,
}: {
  onSubmit: (input: string) => void;
  historyPrev: () => string | undefined;
  historyNext: () => string | undefined;
  // Optional: lets a parent (Terminal.tsx) refocus this exact input when the
  // user clicks anywhere else in the terminal area.
  inputRef?: RefObject<HTMLInputElement | null>;
}) {
  const [value, setValue] = useState("");
  const ownRef = useRef<HTMLInputElement>(null);
  const inputRef = externalRef ?? ownRef;

  useEffect(() => {
    const isDesktop =
      typeof window !== "undefined" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (isDesktop) inputRef.current?.focus();
    // Intentionally runs once on mount only — re-running on every keystroke
    // re-render would fight the user for focus. `inputRef` itself is stable
    // across renders (a ref object never changes identity), so omitting it
    // from deps doesn't risk a stale closure.
  }, []);

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      onSubmit(value);
      setValue("");
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      const recalled = historyPrev();
      if (recalled !== undefined) setValue(recalled);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const recalled = historyNext();
      if (recalled !== undefined) setValue(recalled);
      return;
    }
  }

  return (
    <span className="terminal-input-wrapper">
      <input
        ref={inputRef}
        className="terminal-input"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        autoComplete="off"
        spellCheck={false}
      />
      <span className="cursor-block" />
    </span>
  );
}
