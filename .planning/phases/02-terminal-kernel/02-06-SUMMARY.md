---
phase: 02-terminal-kernel
plan: 06
subsystem: executor
tags: [executor, pipeline, registry-wiring, integration-test, tdd]

# Dependency graph
requires:
  - phase: 02-terminal-kernel
    plan: "01"
    provides: "Pipeline/ParsedCommand AST and parse(input): Pipeline | ParseError"
  - phase: 02-terminal-kernel
    plan: "04"
    provides: "Command.execute(args, stdin, ctx) => CommandResult contract, TerminalContext, registry"
  - phase: 02-terminal-kernel
    plan: "05"
    provides: "Real echo/grep commands as genuine pipeline participants"
provides:
  - "src/lib/terminal/commands/init.ts: side-effect-only module registering all 10 commands"
  - "src/lib/terminal/executor.ts: execute(pipeline: Pipeline, ctx: TerminalContext): CommandResult — synchronous fold-with-early-exit pipeline engine"
  - "src/lib/terminal/executor.test.ts: CMD-03/04/05 integration test suite"
affects: ["Phase 3 (React UI) — useTerminal/Terminal.tsx will call parse() then execute() for the first time; must also import ./commands/init for its registration side effects"]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Synchronous manual for-loop fold (not .reduce()) threading stdout->stdin between pipeline stages, with early-exit returns for unknown commands, cmatrix/tetris-in-pipe, and command-level errors"
    - "cmatrix/tetris pipeline rejection checked BEFORE cmd.execute() runs, keyed on pipeline.commands.length > 1 regardless of stage index — not an !isLast check, which would incorrectly allow a trailing-position cmatrix/tetris"
    - "Side-effect-only registration module (commands/init.ts) — bare imports + register() calls, no exports, imported once by any caller for its module-load side effects"

key-files:
  created:
    - src/lib/terminal/commands/init.ts
    - src/lib/terminal/executor.test.ts
  modified:
    - src/lib/terminal/executor.ts

key-decisions:
  - "[Rule 1 - Bug] Replaced the plan's literal 'ls | cmatrix' test case with 'echo hi | cmatrix'. ls is still a D-02 placeholder stub (real body deferred to Phase 3) that returns { kind: 'error', message: 'not implemented' } — using it as the pipeline's first stage caused the executor's step-6 early-exit-on-command-error rule to fire before the cmatrix rejection check (step 5) was ever reached for the second stage, since the pipeline never got past ls. Switched to echo, a real Phase 2 command, which preserves the exact same CMD-05 last-position intent (a working producer stage feeding into cmatrix) without depending on unimplemented Phase 3 command bodies. Fixed inline before finalizing the GREEN commit; documented as its own commit (cdde82c) for traceability."

requirements-completed: [CMD-03, CMD-04, CMD-05]

# Metrics
duration: ~25min
completed: 2026-07-15
---

# Phase 2 Plan 06: Executor Rewrite + Command Registration Summary

**Rewrote `executor.ts` as the synchronous fold-with-early-exit pipeline engine specified in `Especificaciones/parser.md` §7, wired all 10 commands into the registry for the first time via `commands/init.ts`, and proved ROADMAP.md's Phase 2 success criteria #4 and #5 end-to-end with a real `echo hello | grep hello` pipeline and a real redirect-to-overlay write — this is the final integration point of Phase 2, tying together the parser (02-01), command contract (02-04), and echo/grep (02-05).**

## Performance

- **Duration:** ~25 min
- **Tasks:** 3 (Task 1 registration wiring; Tasks 2+3 executed as one TDD RED/GREEN cycle)
- **Files created:** 2
- **Files modified:** 1

## Accomplishments

- `commands/init.ts`: side-effect-only module with exactly 10 `register(...)` calls (cat, cd, clear, help, ls, whoami, echo, grep, cmatrix, tetris) — closes the exact gap `.planning/codebase/CONCERNS.md` flagged ("Command registration never happens... typing any command name will return 'command not found' because the registry Map is always empty at runtime").
- `executor.ts` fully rewritten: `execute(pipeline: Pipeline, ctx: TerminalContext): CommandResult` — synchronous, no `async`/`Promise`, structured `Pipeline` input instead of a raw string, returns a `CommandResult` value instead of side-effecting through `opts.print`. The old `ExecutorOptions` interface is fully deleted (`grep -c "ExecutorOptions"` → `0`).
- Algorithm implements all three required behaviors in the exact order specified:
  1. Empty pipeline (`commands.length === 0`) short-circuits to `{ kind: 'text', content: '' }` before any command lookup — the precise fix for CONCERNS.md's documented phantom `command not found: ` bug on an empty Enter press.
  2. Unknown command name returns `zsh: command not found: <name>` immediately, never running later stages (verified via a spy showing `print`/`clear` are never called on the second stage).
  3. `cmatrix`/`tetris` are rejected with `<cmd>: no admite pipes ni redirección` in ANY pipeline position (checked via `pipeline.commands.length > 1`, not an `isLast`-only check) — checked before `cmd.execute()` ever runs, so they never actually execute inside a pipe.
  4. `stdin`/`stdout` thread correctly between stages (`echo hello | grep hello` → `{ kind: 'text', content: 'hello' }`).
  5. A final-stage `redirect` routes through `ctx.vfs.write(target, stdin, mode)`; on success nothing is printed to the screen (`{ kind: 'text', content: '' }`) and the write is confirmed by a follow-up `vfs.cat()` call.
- `executor.test.ts`: 8 tests across 5 `describe` blocks, all passing, exercising every behavior line from the plan plus the two named ROADMAP.md Phase 2 success criteria (#4 pipeline+redirect, #5 cmatrix/tetris rejection). Test titles contain the literal substrings `pipeline`, `redirect`, and `no admite pipes`, each independently selectable via `npx vitest run ... -t "<substring>"`.
- `npm test` (full project suite): 8 test files, 64 tests, all passing — zero regressions across every prior Phase 2 plan.
- `npx astro check`: 0 errors, 0 warnings, 0 hints — resolves all 5 pre-existing `executor.ts` compile errors documented by sibling plans 02-03/02-04/02-05 as deferred to this plan.

## Task Commits

1. **Task 1: commands/init.ts** — `9ee5170` (feat) — registers all 10 commands
2. **Task 2+3 RED: executor.test.ts (failing, 8/8 red against old async single-command stub)** — `d14f0aa` (test)
3. **Task 2 GREEN: executor.ts rewrite** — `85d0db3` (feat) — 8/8 tests pass, `npx astro check` 0 errors
4. **Task 3 fix: correct CMD-05 test's producer stage from `ls` to `echo`** — `cdde82c` (test) — see Deviations

**Plan metadata:** (this commit) — SUMMARY.md

## TDD Gate Compliance

Tasks 2 and 3 were executed together as a single RED/GREEN cycle (the plan's own Task 2 acceptance criteria required running `executor.test.ts`, which is Task 3's deliverable — the two tasks are inherently one TDD unit):

- **RED gate:** `d14f0aa` (test) — `executor.test.ts` written first against the OLD single-command async executor stub; confirmed all 8 tests failed (mostly `Promise{}` vs expected `CommandResult` shape mismatches, since the old `execute()` was `async` and took a raw string).
- **GREEN gate:** `85d0db3` (feat) — `executor.ts` rewritten to the new synchronous `Pipeline`-based contract; re-ran the suite and found 7/8 passing, 1 failing (`ls | cmatrix` — see Deviations below) before the final fix.
- **Fix commit:** `cdde82c` (test) — corrected the one failing test's pipeline input; re-ran and confirmed 8/8 GREEN.
- No REFACTOR commit was needed beyond the one test-input correction — the executor implementation itself required no rework after the initial GREEN pass.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Replaced `ls | cmatrix` with `echo hi | cmatrix` in the CMD-05 last-position rejection test**
- **Found during:** Task 3 (executor.test.ts), first GREEN run after the executor rewrite
- **Issue:** The plan's `<behavior>` block specified `parse("ls | cmatrix")` as the CMD-05 last-position test input. `ls.ts` is still a D-02 placeholder stub (per Plan 02-04's summary: "real body deferred to Phase 3") that unconditionally returns `{ kind: 'error', message: 'not implemented' }`. The executor's own step 6 ("if `result.kind === 'error'`, return `result` immediately") correctly fires on `ls`'s stub error at pipeline stage 0, so the pipeline never reaches stage 1 (`cmatrix`) — the cmatrix-rejection check (step 5) is a per-stage check and never gets evaluated for a stage that's never reached.
- **Fix:** Swapped the producer stage from `ls` (unimplemented) to `echo hi` (a real Phase 2 command per Plan 02-05), preserving the exact same test intent — a pipeline where `cmatrix` occupies the last position — without depending on a command body that's out of this phase's scope.
- **Files modified:** `src/lib/terminal/executor.test.ts`
- **Commit:** `cdde82c`

## Known Stubs

None introduced by this plan. `executor.ts` and `commands/init.ts` are both complete, spec-compliant implementations with no placeholder logic. The pre-existing D-02 stub bodies for `cat`, `cd`, `help`, `ls`, `whoami`, `cmatrix`, `tetris` (returning `{ kind: 'error', message: 'not implemented' }`, established in Plan 02-04, real bodies deferred to Phase 3/6) are unchanged by this plan — they are now correctly *registered and reachable* for the first time, which is this plan's exact scope, not a regression.

## Threat Flags

None. This plan's threat register (T-2-06 DoS-not-applicable, T-2-07 Tampering-not-applicable) is accepted as designed — the executor introduces no new trust boundary, no network surface, and no new validation logic; redirect writes reuse Plan 02-03's already-mitigated `VFS.write()` parent-existence checks unchanged.

## Self-Check: PASSED

- `src/lib/terminal/commands/init.ts` — FOUND, 10 `register(` calls confirmed via grep
- `src/lib/terminal/executor.ts` — FOUND, `ExecutorOptions` count 0, rewritten signature confirmed
- `src/lib/terminal/executor.test.ts` — FOUND, 8/8 tests passing
- Commit `9ee5170` (Task 1, feat) — FOUND in git log
- Commit `d14f0aa` (Task 2+3 RED, test) — FOUND in git log
- Commit `85d0db3` (Task 2 GREEN, feat) — FOUND in git log
- Commit `cdde82c` (Task 3 fix, test) — FOUND in git log
- `npm test` — 64/64 passing (verified directly)
- `npx astro check` — 0 errors, 0 warnings, 0 hints (verified directly)

---
*Phase: 02-terminal-kernel*
*Completed: 2026-07-15*
