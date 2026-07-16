// Controlled input field; forwards Enter to the executor
import { useState, type KeyboardEvent } from "react";

export default function TerminalInput({
  onSubmit,
  historyPrev,
  historyNext,
}: {
  onSubmit: (input: string) => void;
  historyPrev: () => string | undefined;
  historyNext: () => string | undefined;
}) {
  const [value, setValue] = useState("");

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
