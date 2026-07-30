// Pure before/atChar/after text split at a clamped cursor index (D-04).
// Used by TerminalInput.tsx to render the visual block cursor as an overlay
// on the character at the caret position — not as an extra empty cell that
// would shift the rest of the line — matching standard terminal block-cursor
// behavior. Pulled out as a standalone pure function so the clamping/slicing
// logic is unit-testable without mounting any React component.
export function splitAtCursor(
  value: string,
  cursorPos: number,
): { before: string; atChar: string; after: string } {
  const clamped = Math.max(0, Math.min(cursorPos, value.length));
  return {
    before: value.slice(0, clamped),
    // Caret at end-of-string has no character to overlay — fall back to a
    // single space so the cursor block still occupies a 1-character-wide
    // cell, matching the classic terminal "block cursor sits on trailing
    // whitespace at end of line" convention.
    atChar: clamped < value.length ? value[clamped] : " ",
    after: value.slice(clamped + 1),
  };
}
