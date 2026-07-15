---
phase: 02-terminal-kernel
plan: 01
subsystem: parser
tags: [lexer, parser, tokenizer, tdd]
dependency-graph:
  requires: []
  provides:
    - "src/lib/terminal/parser/types.ts: Token, TokenKind, ParsedCommand, Pipeline, ParseError"
    - "src/lib/terminal/parser/lexer.ts: tokenize(input: string): Token[]"
    - "src/lib/terminal/parser/parser.ts: parse(input: string): Pipeline | ParseError"
  affects:
    - "src/lib/terminal/executor.ts (future plan — currently unchanged, calls the old stub API)"
tech-stack:
  added: []
  patterns:
    - "character-by-character state-machine lexer (inSingleQuote/inDoubleQuote booleans + buffer, no regex)"
    - "flat Token[] -> pipe-segmented parseCommand() recursive-descent-style parser"
    - "empty-input short-circuit before any pipe-segmentation logic (fixes CONCERNS.md phantom-command bug)"
key-files:
  created:
    - src/lib/terminal/parser/lexer.test.ts
    - src/lib/terminal/parser/parser.test.ts
  modified:
    - src/lib/terminal/parser/types.ts
    - src/lib/terminal/parser/lexer.ts
    - src/lib/terminal/parser/parser.ts
decisions:
  - "TokenKind splits redirect into redirect-out/redirect-append per RESEARCH.md Open Question 1, so downstream code never inspects .value to distinguish > from >>"
  - "Dropped the unspecified `flags` field from ParsedCommand (CONTEXT.md Claude's Discretion) — never referenced by any spec"
metrics:
  duration: "~15 minutes"
  completed: "2026-07-15"
---

# Phase 2 Plan 1: Parser Lexer/Grammar Summary

Real character-by-character tokenizer and pipe-aware recursive-descent parser replacing the Phase-1 no-op stubs, matching `Especificaciones/parser.md` §2-3 exactly.

## What Was Built

**Task 1 — `tokenize()` (lexer.ts) + contracts (types.ts):**
- `TokenKind` now `"word" | "pipe" | "redirect-out" | "redirect-append" | "eof"` (redirect split into two kinds).
- `ParsedCommand` gained an optional `redirect: { type: 'overwrite' | 'append'; target: string }` and dropped the dead `flags` field.
- New `Pipeline { commands: ParsedCommand[] }` and `ParseError { kind: 'error'; message: string }` types.
- `tokenize()` implemented as a single `for` loop tracking `inSingleQuote`/`inDoubleQuote` booleans and a `buffer` string. Quote nesting resolved correctly (`"it's fine"` groups into one WORD because double-quote state ignores the single-quote char). `>>` detected via one-character lookahead. Unclosed quotes never throw — the buffer flushes as a plain WORD at end of input, per spec §2.3.
- 7 edge-case-first tests in `lexer.test.ts` (happy path, empty input, nested quotes, `>>` lookahead, `>` single, unclosed quote, pipe token) — all pass.

**Task 2 — `parse()` (parser.ts):**
- Algorithm: `tokenize(input)` → filter trailing `eof` → if zero real tokens, return `{ commands: [] }` immediately (before any pipe-segmentation) — this is the exact fix for the CONCERNS.md-documented empty-input bug where the executor previously printed `command not found: ` for an empty Enter press.
- Tokens split into segments on `pipe`; any zero-length segment (covers leading pipe, trailing pipe, double pipe) triggers a single `ParseError` with message `"zsh: syntax error near unexpected token '|'"`.
- `parseCommand(segment, isLast)` helper: collects leading `word` tokens into `name`/`args`, then on a redirect token requires exactly one following `word` target (else `"redirection target expected"` error) and rejects any tokens after the target (`"multiple redirections not allowed"` error). A redirect found on a non-final segment returns the same pipe-syntax error class per spec §7.4.
- 11 edge-case-first tests in `parser.test.ts` covering every case named in ROADMAP.md's Phase 2 success criterion #1: empty/whitespace input, happy path, leading/trailing/double pipe, redirect-with-no-target, multiple-redirects, valid final-stage redirect, non-final-stage redirect rejection, and `>>` append-type redirect.

## Verification

- `npx vitest run src/lib/terminal/parser/lexer.test.ts` — 7/7 pass
- `npx vitest run src/lib/terminal/parser/parser.test.ts` — 11/11 pass
- `npx vitest run src/lib/terminal/parser` (whole directory) — 18/18 pass
- `npm test` (full suite, includes Phase 1's `build-tree.test.ts`) — 20/20 pass, no regression
- `-t "quote"`, `-t "empty"`, `-t "pipe"`, `-t "redirect"`, `-t "final"` each select at least one real test (confirmed individually)
- `grep -n "flags" src/lib/terminal/parser/types.ts` — no match
- `grep -n "export interface Pipeline"` / `"export interface ParseError"` — both match
- `npx tsc --noEmit` — no parser-module-related errors

## TDD Gate Compliance

Both tasks followed strict RED → GREEN:
- Task 1: `lexer.test.ts` written and run against the stub (`tokenize` returning `[]`) — confirmed all 7 tests failed (RED) before `lexer.ts`/`types.ts` were rewritten. Then all 7 passed (GREEN).
- Task 2: `parser.test.ts` written and run against the stub (`parse` returning a hardcoded empty `ParsedCommand`) — confirmed all 11 tests failed (RED) before `parser.ts` was rewritten. Then all 11 passed (GREEN).
- No REFACTOR commit was needed — both implementations were clean on the first GREEN pass.

## Deviations from Plan

None — plan executed exactly as written. Algorithm followed the plan's task 2 action description verbatim (empty-check before segmentation, single zero-length-segment check covering all three pipe-syntax errors, redirect-target/multiple-redirect/non-final-stage checks in `parseCommand`).

## Known Stubs

None. `tokenize()` and `parse()` are both complete, spec-compliant implementations — no placeholder logic remains in either file.

## Threat Flags

None. This plan's only threat-register entry (T-2-03, DoS via malformed pipeline syntax) is fully mitigated as designed: `parse()` never throws on any malformed input, every negative-grammar path returns an explicit `ParseError` object (verified by the 8 negative-path tests in `parser.test.ts`). No new network endpoints, auth paths, or trust-boundary-crossing surface was introduced — the parser remains agnostic of VFS and registry per spec §3.3.

## Self-Check: PASSED

All created/modified files and both task commits verified present on disk and in git history.
