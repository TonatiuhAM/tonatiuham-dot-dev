---
phase: 02-terminal-kernel
plan: 04
subsystem: commands
tags: [command-contract, registry, types, kernel]
dependency-graph:
  requires: []
  provides:
    - "src/lib/terminal/commands/types.ts: CommandResult union, TerminalContext, Command contract"
    - "src/lib/terminal/commands/registry.ts: verified register/getCommand/getAllCommands"
  affects:
    - "src/lib/terminal/executor.ts (Plan 02-03, wave 2, depends_on 02-02): must be rewritten to call command.execute(args, stdin, ctx) per the new contract"
    - "src/lib/terminal/commands/core/*.ts and fun/*.ts (Phase 3/6): real bodies replace the D-02 placeholder"
tech-stack:
  added: []
  patterns:
    - "Discriminated CommandResult union (text/pager/panel/clear/error), defined in full even though pager/panel have no consumer yet"
    - "D-02 placeholder convention: { kind: 'error', message: 'not implemented' } for stub command bodies"
key-files:
  created:
    - src/lib/terminal/commands/registry.test.ts
  modified:
    - src/lib/terminal/commands/types.ts
    - src/lib/terminal/commands/registry.ts (verified only, no code change)
    - src/lib/terminal/commands/core/cat.ts
    - src/lib/terminal/commands/core/cd.ts
    - src/lib/terminal/commands/core/clear.ts
    - src/lib/terminal/commands/core/help.ts
    - src/lib/terminal/commands/core/ls.ts
    - src/lib/terminal/commands/core/whoami.ts
    - src/lib/terminal/commands/fun/cmatrix.ts
    - src/lib/terminal/commands/fun/tetris.ts
decisions: []
metrics:
  duration: "~15 minutes"
  completed: "2026-07-15"
---

# Phase 2 Plan 04: Command Contract Rewrite Summary

Rewrote `Command.execute` from `(ctx) => void | Promise<void>` to `(args, stdin, ctx) => CommandResult`, added the full 5-variant `CommandResult` discriminated union, verified `registry.ts` compiles unchanged against the new contract with a passing 4-test suite, and signature-patched all 8 Phase-1 stub commands so the whole registry compiles under the new contract.

## What Was Built

**Task 1 — `commands/types.ts` rewrite:**
- `CommandResult` discriminated union: `text | pager | panel | clear | error` (5 variants), defined in full now per RESEARCH.md's rationale (avoids a breaking change when Phase 4/6 start consuming `pager`/`panel`).
- `TerminalContext` replaces `CommandContext` — drops the dead `args`/`flags` fields (they are now `execute`'s own explicit parameters).
- `Command.execute(args: string[], stdin: string, ctx: TerminalContext): CommandResult` — the unified contract required by CMD-02.

**Task 2 — `registry.ts` verification + test suite:**
- `registry.ts` required zero code changes — its `Map<string, Command>`-based implementation was already structurally correct for CMD-01 and compiles cleanly against the new `Command` type from Task 1.
- Added `registry.test.ts` (4 tests, all passing): register/getCommand roundtrip returns the exact same object reference, `getCommand` on an unregistered name returns `undefined` (not a throw), `getAllCommands` includes every registered command (order-independent, via `toContain`), and duplicate-name registration follows "last write wins" (native `Map.set` semantics).

**Task 3 — signature-patch the 8 legacy stub commands (D-01/D-02):**
- `cat.ts`, `cd.ts`, `help.ts`, `ls.ts`, `whoami.ts`, `fun/cmatrix.ts`, `fun/tetris.ts`: `execute(_args, _stdin, _ctx)` now returns the D-02 placeholder `{ kind: 'error', message: 'not implemented' }` — matching the existing `vfs.ts` stub convention. Real bodies are Phase 3 (core commands) / Phase 6 (cmatrix/tetris panels) scope.
- `clear.ts` — the one exception per the plan: preserves its real `ctx.clear()` side effect (now called via the third parameter) and returns `{ kind: 'clear' }` instead of the generic placeholder, since `clear` is genuinely Phase-2-complete behavior, not a stub.

## Verification

- `npx vitest run` — 2 test files, 6 tests, all passing (registry.test.ts's 4 new tests + build-tree.test.ts's 2 pre-existing Phase-1 tests, confirming no regression).
- `npx astro check` — zero errors in any of the 8 patched files and in `types.ts`/`registry.ts`. One pre-existing error surfaced in `src/lib/terminal/executor.ts` (out of scope for this plan — see "Cross-Plan Integration Note" below).
- Acceptance criteria greps all pass: `flags` count in `types.ts` is 0; `kind:` count is 5; the exact `execute(args: string[], stdin: string, ctx: TerminalContext): CommandResult` signature is present; `clear.ts` has exactly one `kind: "clear"` and one `ctx.clear()` call; all 7 other patched files have exactly one `not implemented` string each.

## Cross-Plan Integration Note (not a deviation — expected wave-boundary effect)

`npx astro check` reports one compile error in `src/lib/terminal/executor.ts` (`Expected 3 arguments, but got 1` on its `command.execute({...})` call site). This file is **not** in this plan's `files_modified` scope — it belongs to Plan 02-03 (wave 2, `depends_on: ["02-02"]`), which rewrites `executor.ts` to call `command.execute(args, stdin, ctx)` per the new contract this plan established. This is the expected, documented consequence of Task 1's breaking contract change (confirmed safe in `02-CONTEXT.md`'s Integration Points: `useTerminal.ts`/`Terminal.tsx` don't import the kernel yet, so the break has zero blast radius outside `executor.ts` itself and its future test file). The error will disappear once Plan 02-03 lands in wave 2. Plan 02-04's own acceptance criteria correctly scope verification to "no errors in any of the 8 patched files," which this plan satisfies.

## Deviations from Plan

None — plan executed exactly as written. `registry.ts` needed no code change, exactly as the plan predicted ("no code change expected unless the compiler flags an issue").

## Known Stubs

The following 7 command bodies intentionally return `{ kind: 'error', message: 'not implemented' }` per D-01/D-02 — this is the plan's explicit, documented scope boundary, not an oversight:

| File | Reason | Resolved by |
|------|--------|-------------|
| `src/lib/terminal/commands/core/cat.ts` | Signature-only patch; real body deferred | Phase 3 (N1-xx) |
| `src/lib/terminal/commands/core/cd.ts` | Signature-only patch; real body deferred | Phase 3 (N1-xx) |
| `src/lib/terminal/commands/core/help.ts` | Signature-only patch; real body deferred | Phase 3 (N1-xx) |
| `src/lib/terminal/commands/core/ls.ts` | Signature-only patch; real body deferred | Phase 3 (N1-xx) |
| `src/lib/terminal/commands/core/whoami.ts` | Signature-only patch; real body deferred | Phase 3 (N1-xx) |
| `src/lib/terminal/commands/fun/cmatrix.ts` | Signature-only patch; real body deferred | Phase 6 (panel implementation) |
| `src/lib/terminal/commands/fun/tetris.ts` | Signature-only patch; real body deferred | Phase 6 (panel implementation) |

`clear.ts` is NOT a stub — it retains its real, working `ctx.clear()` behavior.

## Threat Flags

None — this plan only changes internal type contracts and registers no new user-facing behavior beyond placeholder returns and the already-real `clear` side effect, matching the plan's own threat model disposition (T-2-05: accept, no new attack surface).

## Self-Check: PASSED

- `src/lib/terminal/commands/types.ts` — FOUND, verified via grep (flags=0, kind=5, execute signature present)
- `src/lib/terminal/commands/registry.ts` — FOUND, unchanged, compiles
- `src/lib/terminal/commands/registry.test.ts` — FOUND, 4/4 tests passing
- `src/lib/terminal/commands/core/cat.ts` — FOUND, patched
- `src/lib/terminal/commands/core/cd.ts` — FOUND, patched
- `src/lib/terminal/commands/core/clear.ts` — FOUND, patched (real body preserved)
- `src/lib/terminal/commands/core/help.ts` — FOUND, patched
- `src/lib/terminal/commands/core/ls.ts` — FOUND, patched
- `src/lib/terminal/commands/core/whoami.ts` — FOUND, patched
- `src/lib/terminal/commands/fun/cmatrix.ts` — FOUND, patched
- `src/lib/terminal/commands/fun/tetris.ts` — FOUND, patched
- Commit 516b3a3 (Task 1) — FOUND in git log
- Commit 816718f (Task 2) — FOUND in git log
- Commit e3818ff (Task 3) — FOUND in git log
