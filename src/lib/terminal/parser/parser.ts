// Converts a token list into a ParsedCommand structure
import type { ParsedCommand } from "./types";
import { tokenize } from "./lexer";

export function parse(input: string): ParsedCommand {
  const _tokens = tokenize(input);
  return { name: "", args: [], flags: {} };
}
