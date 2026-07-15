// Breaks raw input strings into a flat token list
import type { Token } from "./types";

export function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let buffer = "";
  let inSingleQuote = false;
  let inDoubleQuote = false;

  const flush = () => {
    if (buffer.length > 0) {
      tokens.push({ kind: "word", value: buffer });
      buffer = "";
    }
  };

  for (let i = 0; i < input.length; i++) {
    const char = input[i];

    if (inSingleQuote) {
      if (char === "'") {
        inSingleQuote = false;
      } else {
        buffer += char;
      }
      continue;
    }

    if (inDoubleQuote) {
      if (char === '"') {
        inDoubleQuote = false;
      } else {
        buffer += char;
      }
      continue;
    }

    if (char === "'") {
      inSingleQuote = true;
      continue;
    }

    if (char === '"') {
      inDoubleQuote = true;
      continue;
    }

    if (char === " " || char === "\t") {
      flush();
      continue;
    }

    if (char === "|") {
      flush();
      tokens.push({ kind: "pipe", value: "|" });
      continue;
    }

    if (char === ">") {
      flush();
      if (input[i + 1] === ">") {
        tokens.push({ kind: "redirect-append", value: ">>" });
        i++;
      } else {
        tokens.push({ kind: "redirect-out", value: ">" });
      }
      continue;
    }

    buffer += char;
  }

  flush();
  tokens.push({ kind: "eof", value: "" });

  return tokens;
}
