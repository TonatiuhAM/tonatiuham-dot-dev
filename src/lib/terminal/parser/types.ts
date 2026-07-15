// Token and AST node types produced by the lexer/parser

export type TokenKind = "word" | "pipe" | "redirect-out" | "redirect-append" | "eof";

export interface Token {
  kind: TokenKind;
  value: string;
}

export interface ParsedCommand {
  name: string;
  args: string[];
  redirect?: { type: "overwrite" | "append"; target: string };
}

export interface Pipeline {
  commands: ParsedCommand[];
}

export interface ParseError {
  kind: "error";
  message: string;
}
