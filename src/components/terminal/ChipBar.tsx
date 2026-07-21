// Mobile-only chip row (D-03..D-07): 5 command chips + Tab/history controls,
// pinned above the terminal input. Every chip routes through the exact same
// paths a typed command or physical key would take — `onSubmit` is
// `terminal.submit` itself, and the Tab/↑/↓ controls call into
// TerminalInput's exposed `TerminalInputHandle` (Plan 05-01's actionsRef
// contract) rather than duplicating completion/history logic here.
import type { RefObject } from "react";
import type { TerminalInputHandle } from "./TerminalInput";

// UI-SPEC's Copywriting Contract locks this exact label order (D-06): the
// 5 command chips first, then Tab/↑/↓ — label text matches the real command
// name 1:1 so tapping "help" both reads as and does exactly what typing
// "help" does.
const COMMAND_CHIPS = ["help", "about", "projects", "cv", "contact"];

export default function ChipBar({
  onSubmit,
  actionsRef,
}: {
  onSubmit: (input: string) => void;
  actionsRef: RefObject<TerminalInputHandle | null>;
}) {
  return (
    <div className="chip-bar">
      {COMMAND_CHIPS.map((name) => (
        <button key={name} type="button" className="chip-pill" onClick={() => onSubmit(name)}>
          {name}
        </button>
      ))}
      <button
        type="button"
        className="chip-pill"
        aria-label="Autocompletar"
        onClick={() => actionsRef.current?.triggerTab()}
      >
        Tab
      </button>
      <button
        type="button"
        className="chip-pill"
        aria-label="Comando anterior"
        onClick={() => actionsRef.current?.triggerHistoryPrev()}
      >
        ↑
      </button>
      <button
        type="button"
        className="chip-pill"
        aria-label="Comando siguiente"
        onClick={() => actionsRef.current?.triggerHistoryNext()}
      >
        ↓
      </button>
    </div>
  );
}
