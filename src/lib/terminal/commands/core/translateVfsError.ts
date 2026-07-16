// Shared Spanish-casual translation for the VFS's English error strings —
// avoids cat/cd/ls/tree/contact/music each hand-rolling the same mapping
// (D-06/D-07: only new Phase 3 command-level VFS errors adopt this voice;
// Phase 2's zsh-style parser/pipeline errors stay in English, untouched here).
const KNOWN_TRANSLATIONS: Record<string, string> = {
  "No such file or directory": "no existe el archivo o directorio",
  "Not a directory": "no es un directorio",
  "Not a file": "no es un archivo",
};

export function translateVfsError(
  error: string | undefined,
): { message: string; standalone: boolean } {
  if (!error) {
    return { message: "error desconocido", standalone: false };
  }
  const known = KNOWN_TRANSLATIONS[error];
  if (known !== undefined) {
    return { message: known, standalone: false };
  }
  // Anything else is already a complete, already-Spanish message (root
  // restriction, binary-file rejection) — pass through verbatim, caller
  // must print it alone with no `cmd: path:` prefix.
  return { message: error, standalone: true };
}
