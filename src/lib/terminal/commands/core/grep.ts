// grep — filters lines by a regex pattern, reading from stdin when piped or a VFS file when standalone
import type { Command } from "../types";

// Module-private: wraps RegExp construction so a malformed pattern (e.g. an
// unbalanced `[`) never throws past this boundary (T-2-02 mitigation).
function safeGrep(
  pattern: string,
  text: string,
): { ok: true; lines: string[] } | { ok: false; error: string } {
  let re: RegExp;
  try {
    re = new RegExp(pattern);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `grep: patrón inválido: ${message}` };
  }
  const lines = text.split("\n").filter((line) => re.test(line));
  return { ok: true, lines };
}

export const grep: Command = {
  name: "grep",
  description: "Filter lines matching a regex pattern",
  execute(args, stdin, ctx) {
    const [pattern, filename] = args;
    if (!pattern) {
      return { kind: "error", message: "grep: falta el patrón" };
    }

    let source: string;
    if (stdin !== "") {
      source = stdin;
    } else {
      if (!filename) {
        return { kind: "error", message: "grep: falta el archivo" };
      }
      const catResult = ctx.vfs.cat(filename);
      if (!catResult.ok || catResult.content === undefined) {
        return {
          kind: "error",
          message: catResult.error ?? "grep: archivo no encontrado",
        };
      }
      source = catResult.content;
    }

    const result = safeGrep(pattern, source);
    if (!result.ok) {
      return { kind: "error", message: result.error };
    }
    return { kind: "text", content: result.lines.join("\n") };
  },
};
