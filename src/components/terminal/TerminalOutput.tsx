// Renders the scrollable list of past output lines
import type { OutputLine as OutputLineData } from "./hooks/terminalReducer";
import OutputLineRow from "./OutputLine";

export default function TerminalOutput({ lines }: { lines: OutputLineData[] }) {
  return (
    <div className="terminal-output">
      {lines.map((line) => (
        <OutputLineRow key={line.id} line={line} />
      ))}
    </div>
  );
}
