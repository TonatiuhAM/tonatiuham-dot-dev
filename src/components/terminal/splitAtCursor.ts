// Pure before/after text split at a clamped cursor index (D-04). Used by
// TerminalInput.tsx to render the visual block cursor between two spans
// instead of always trailing the full value — pulled out as a standalone
// pure function so the clamping/slicing logic is unit-testable without
// mounting any React component.
export function splitAtCursor(
  value: string,
  cursorPos: number,
): { before: string; after: string } {
  const clamped = Math.max(0, Math.min(cursorPos, value.length));
  return { before: value.slice(0, clamped), after: value.slice(clamped) };
}
