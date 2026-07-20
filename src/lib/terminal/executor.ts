// Synchronous fold-with-early-exit pipeline engine — ties the parser's Pipeline
// AST, the command registry, and the VFS together. Threads stdout -> stdin
// between pipeline stages and routes a final-stage redirect to the VFS overlay.
// Callers are responsible for calling parse() first and handling a ParseError
// before ever calling execute() (see Especificaciones/parser.md §7).
import { getCommand } from "./commands/registry";
import type { CommandResult, TerminalContext } from "./commands/types";
import type { Pipeline } from "./parser/types";

export function execute(pipeline: Pipeline, ctx: TerminalContext): CommandResult {
  if (pipeline.commands.length === 0) {
    return { kind: "text", content: "" };
  }

  let stdin = "";
  let lastResult: CommandResult = { kind: "text", content: "" };

  for (let i = 0; i < pipeline.commands.length; i++) {
    const parsed = pipeline.commands[i]!;
    const isLast = i === pipeline.commands.length - 1;
    const cmd = getCommand(parsed.name);

    if (!cmd) {
      return { kind: "error", message: `zsh: command not found: ${parsed.name}` };
    }

    // cmatrix/tetris must never actually run inside a pipeline, nor with a redirect
    // attached — checked BEFORE execute(), regardless of position (first/middle/last)
    // or whether the pipeline has only one stage (`cmatrix > out.txt` is redirect-only
    // but still forbidden per Especificaciones/parser.md §7.3).
    const isPanelCommand = cmd.name === "cmatrix" || cmd.name === "tetris";
    if (isPanelCommand && (pipeline.commands.length > 1 || parsed.redirect)) {
      return { kind: "error", message: `${cmd.name}: no admite pipes ni redirección` };
    }

    // less is the one command that must NEVER even run mid-pipe or with a
    // redirect attached — checked BEFORE execute() so its exact error timing
    // (never invoking cmd.execute() at all) is preserved regardless of what
    // the generalized post-execute check below would otherwise decide once
    // less's own result came back. The redirect check must run even when
    // less IS last: otherwise `cat x | less > out.txt` would silently write
    // an empty file, since less's `pager`-kind result maps to stdin = "" in
    // the redirect-write branch below (Especificaciones/parser.md §6.2,
    // RESEARCH.md Pitfall 1).
    if (cmd.name === "less" && (!isLast || parsed.redirect)) {
      return { kind: "error", message: "zsh: syntax error near unexpected token '|'" };
    }

    const result = cmd.execute(parsed.args, stdin, ctx);
    if (result.kind === "error") return result;

    // Generalizes the less-specific guard above to every pager-producing
    // command (about/cv/projects today, any future one tomorrow) without
    // further executor changes: a `pager`-kind result is only ever valid as
    // the pipeline's sole final output. Placed BEFORE `lastResult = result`
    // and the redirect-write branch below so a rejected pager result is
    // never threaded into stdin, never assigned to lastResult, and never
    // reaches the VFS overlay write (Especificaciones/parser.md §7.3/§10).
    if (result.kind === "pager" && (!isLast || parsed.redirect)) {
      return { kind: "error", message: "zsh: syntax error near unexpected token '|'" };
    }

    lastResult = result;
    stdin = result.kind === "text" ? result.content : "";

    if (isLast && parsed.redirect) {
      const writeResult = ctx.vfs.write(parsed.redirect.target, stdin, parsed.redirect.type);
      if (!writeResult.ok) {
        return {
          kind: "error",
          message: writeResult.error ?? `${parsed.redirect.target}: No such file or directory`,
        };
      }
      return { kind: "text", content: "" };
    }
  }

  return lastResult;
}
