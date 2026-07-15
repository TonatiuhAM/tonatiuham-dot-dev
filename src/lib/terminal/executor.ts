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

    // cmatrix/tetris must never actually run inside a pipeline — checked BEFORE
    // execute(), regardless of position (first/middle/last), not just non-final
    // position (that would incorrectly allow `ls | cmatrix`).
    if (pipeline.commands.length > 1 && (cmd.name === "cmatrix" || cmd.name === "tetris")) {
      return { kind: "error", message: `${cmd.name}: no admite pipes ni redirección` };
    }

    const result = cmd.execute(parsed.args, stdin, ctx);
    if (result.kind === "error") return result;

    lastResult = result;
    stdin = result.kind === "text" ? result.content : "";

    if (isLast && parsed.redirect) {
      const writeResult = ctx.vfs.write(parsed.redirect.target, stdin, parsed.redirect.type);
      if (!writeResult.ok) {
        return {
          kind: "error",
          message: `${parsed.redirect.target}: No such file or directory`,
        };
      }
      return { kind: "text", content: "" };
    }
  }

  return lastResult;
}
