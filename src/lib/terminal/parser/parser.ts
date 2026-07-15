// Converts a token list into a Pipeline (or a ParseError on malformed grammar)
import type { ParsedCommand, ParseError, Pipeline, Token } from "./types";
import { tokenize } from "./lexer";

function syntaxErrorPipe(): ParseError {
  return { kind: "error", message: "zsh: syntax error near unexpected token '|'" };
}

function parseCommand(segment: Token[], isLast: boolean): ParsedCommand | ParseError {
  if (segment.length === 0 || segment[0].kind !== "word") {
    return syntaxErrorPipe();
  }

  const name = segment[0].value;
  const args: string[] = [];
  let redirect: ParsedCommand["redirect"];

  let i = 1;
  for (; i < segment.length; i++) {
    const token = segment[i];
    if (token.kind === "redirect-out" || token.kind === "redirect-append") {
      const targetToken = segment[i + 1];
      if (!targetToken) {
        return { kind: "error", message: "zsh: parse error: redirection target expected" };
      }
      if (segment.length > i + 2) {
        return {
          kind: "error",
          message: "zsh: parse error: multiple redirections not allowed",
        };
      }
      redirect = {
        type: token.kind === "redirect-append" ? "append" : "overwrite",
        target: targetToken.value,
      };
      i = segment.length; // consumed the rest of the segment
      break;
    }
    if (token.kind === "word") {
      args.push(token.value);
    }
  }

  if (redirect && !isLast) {
    return syntaxErrorPipe();
  }

  const command: ParsedCommand = { name, args };
  if (redirect) {
    command.redirect = redirect;
  }
  return command;
}

export function parse(input: string): Pipeline | ParseError {
  const tokens = tokenize(input).filter((t) => t.kind !== "eof");

  if (tokens.length === 0) {
    return { commands: [] };
  }

  const segments: Token[][] = [[]];
  for (const token of tokens) {
    if (token.kind === "pipe") {
      segments.push([]);
    } else {
      segments[segments.length - 1].push(token);
    }
  }

  if (segments.some((segment) => segment.length === 0)) {
    return syntaxErrorPipe();
  }

  const commands: ParsedCommand[] = [];
  for (let i = 0; i < segments.length; i++) {
    const result = parseCommand(segments[i], i === segments.length - 1);
    if ("kind" in result && result.kind === "error") {
      return result;
    }
    commands.push(result as ParsedCommand);
  }

  return { commands };
}
