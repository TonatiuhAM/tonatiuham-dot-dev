// Token and AST node types produced by the lexer/parser

export type TokenKind = "word" | "pipe" | "redirect" | "eof";

export interface Token {
  kind: TokenKind;
  value: string;
}

export interface ParsedCommand {
  name: string;
  args: string[];
  flags: Record<string, string | boolean>;
}
