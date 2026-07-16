// Single output row renderer — memoized so appending new lines never
// re-renders the entire scrollback buffer (UI-06).
import React from "react";
import type { OutputLine as OutputLineData } from "./hooks/terminalReducer";
import { renderOutputLine } from "./renderOutputLine";

const OutputLineRow = React.memo(function OutputLineRow({ line }: { line: OutputLineData }) {
  return <div className={`line-${line.variant}`}>{renderOutputLine(line.text)}</div>;
});

export default OutputLineRow;
