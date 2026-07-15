---
phase: 02-terminal-kernel
plan: 05
subsystem: commands
tags: [command-contract, echo, grep, regex, tdd, pipe-consumer]

# Dependency graph
requires:
  - phase: 02-terminal-kernel
    plan: "04"
    provides: "Unified Command.execute(args, stdin, ctx) => CommandResult contract and TerminalContext shape"
  - phase: 02-terminal-kernel
    plan: "03"
    provides: "VFS.cat(path) for grep's standalone (non-piped) file-read mode"
provides:
  - "src/lib/terminal/commands/core/echo.ts: real echo Command, args.join(' ') as text output"
  - "src/lib/terminal/commands/core/grep.ts: real grep Command with safeGrep() regex line filter, dual stdin-or-file contract"
affects: ["02-terminal-kernel plan 06 (executor rewrite) — echo/grep are the real pipeline participants for `echo hello | grep hello`"]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "safeGrep() module-private helper: try/catch around `new RegExp(pattern)`, never lets a malformed pattern throw past the command boundary"
    - "D-06 single-function dual contract: grep.execute branches exactly once on `stdin !== ''` — no separate standalone/pipe code paths"

key-files:
  created:
    - src/lib/terminal/commands/core/echo.ts
    - src/lib/terminal/commands/core/echo.test.ts
    - src/lib/terminal/commands/core/grep.ts
    - src/lib/terminal/commands/core/grep.test.ts
  modified:
    - src/lib/terminal/vfs/test-helpers.ts

key-decisions:
  - "Extended makeTestVFS()'s about.md fixture from a 2-line placeholder to a 3-line body containing a distinctive 'Linux' line, so grep's standalone-mode test has real multi-line content to filter against. Verified no other test file (vfs.test.ts) asserts the exact prior string, so this is a safe, additive fixture change (Rule 2 — missing test infrastructure needed for correctness of this task's tests)."

requirements-completed: [CMD-02]

# Metrics
duration: ~15min
completed: 2026-07-15
---

# Phase 2 Plan 05: echo and grep Commands Summary

**Implemented minimal real `echo` and `grep` commands per D-04/D-05/D-06, giving Plan 02-06's executor rewrite two genuine pipeline participants (`echo hello | grep hello`) instead of test doubles — `grep` in particular proves the single-function stdin-or-file dual contract and safely rejects malformed regex patterns instead of throwing.**

## Performance

- **Duration:** ~15 min
- **Tasks:** 2 (both TDD RED/GREEN)
- **Files created:** 4
- **Files modified:** 1

## Accomplishments

- `echo.ts`: trivial demonstration of the unified `execute(args, stdin, ctx) => CommandResult` contract — `args.join(" ")` as `{ kind: 'text', content }`, ignoring `stdin`/`ctx` (prefixed `_stdin`/`_ctx` per convention)
- `grep.ts`: module-private `safeGrep(pattern, text)` wraps `new RegExp(pattern)` in `try/catch`, returning `{ ok: false, error: 'grep: patrón inválido: ...' }` on a malformed pattern instead of throwing (T-2-02 mitigation) — confirmed by a dedicated regression test asserting `expect(() => grep.execute(...)).not.toThrow()`
- `grep`'s `execute(args, stdin, ctx)` is exactly one function body that branches once on `stdin !== ''` (D-06): pipe-consumer mode uses `stdin` and ignores any positional filename; standalone mode requires a filename and reads it via `ctx.vfs.cat(filename)`
- Regex support confirmed genuine (not literal substring) via a `^h.*o$` anchor test that correctly excludes `hi` and `foo` while matching `hello`
- 10 new tests (3 echo + 7 grep) covering every behavior line in the plan: single/multi/no-arg echo; standalone file read; pipe-consumer stdin priority over a stale filename arg; full regex matching; malformed-regex non-throwing error; missing-pattern error; missing-file error; file-not-found error surfaced from the VFS
- `grep -c "execute(args" src/lib/terminal/commands/core/grep.ts` returns `1`, confirming the single-function-body rule was followed exactly, not split into standalone/pipe variants
- Full suite: `npm test` — 7 test files, 56 tests, all passing (10 new + 46 pre-existing, zero regressions)
- `npx astro check` — zero errors in any file touched by this plan; the 5 pre-existing errors in `src/lib/terminal/executor.ts` are out of this plan's `files_modified` scope (deferred to Plan 02-06's executor rewrite, as already documented in Plan 02-03's summary)

## Task Commits

Each task was committed atomically, following the plan's `tdd="true"` RED/GREEN gate sequence:

1. **Task 1: echo.test.ts (RED)** — `bea1b12` (test)
2. **Task 1: echo.ts (GREEN)** — `15444ad` (feat)
3. **Task 2: grep.test.ts (RED)** — `54de039` (test)
4. **Task 2: grep.ts (GREEN)** — `2c47b8e` (feat)

**Plan metadata:** (this commit) — SUMMARY.md

## TDD Gate Compliance

- RED gate commits present: `bea1b12` (echo), `54de039` (grep) — both confirmed failing (`Cannot find module`) before their implementation commits
- GREEN gate commits present: `15444ad` (echo, 3/3 passing), `2c47b8e` (grep, 7/7 passing) — both confirmed passing after implementation
- No REFACTOR commit — no post-GREEN cleanup was needed for either task

## Files Created/Modified

- `src/lib/terminal/commands/core/echo.ts` — real `Command` implementation, one-line module header, single object literal
- `src/lib/terminal/commands/core/echo.test.ts` — 3 tests (single arg, multi-arg join, no-args edge case)
- `src/lib/terminal/commands/core/grep.ts` — module-private `safeGrep()` helper + real `Command` implementation with the single-function dual contract
- `src/lib/terminal/commands/core/grep.test.ts` — 7 tests covering every behavior line named in the plan
- `src/lib/terminal/vfs/test-helpers.ts` — `makeTestVFS()`'s `about.md` fixture extended to a 3-line body including a `Linux`-containing line (see Decisions Made)

## Decisions Made

- **[Rule 2 - Missing test infrastructure] Extended the shared `about.md` test fixture.** grep's standalone-mode test (behavior line 1 of the plan) requires "a real `VFS` ... with a file containing multiple lines" — the existing `makeTestVFS()` fixture's `about.md` was only `"# About\nTest content"`, with no distinctive line to grep for. Extended it to `"# About\nI use Linux and Hyprland daily.\nTest content"`. Verified via grep across `vfs.test.ts` that no existing test asserts the prior exact content string — this is a safe, additive change shared by both `vfs.test.ts` (still 22/22 passing) and the new `grep.test.ts`. Files modified: `src/lib/terminal/vfs/test-helpers.ts`. Commit: `54de039`.
- **[Rule 1 - Bug, test-local] Corrected grep's standalone-mode test file path.** The RED commit's test used `"about.md"` as the filename argument, but `makeTestVFS()`'s `cwd` is `['home', 'tonatiuham']` and `about.md` lives at `personal/about.md` relative to that cwd — the first GREEN run correctly surfaced `{ kind: 'error', message: 'No such file or directory' }` instead of the expected match, proving the test itself (not `grep.ts`) had the wrong path. Fixed the test's filename argument to `"personal/about.md"` before finalizing the GREEN commit. Files modified: `src/lib/terminal/commands/core/grep.test.ts`. Commit: `2c47b8e`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing test infrastructure] Extended `about.md` fixture with multi-line, grep-able content** — see "Decisions Made" above.

**2. [Rule 1 - Bug] Fixed wrong relative file path in grep's own standalone-mode test** — see "Decisions Made" above. Caught during the GREEN run (test failed against the correct implementation, proving the test was wrong, not the code), fixed inline before committing GREEN.

## Deferred Issues

- `npx astro check`'s 5 pre-existing errors in `src/lib/terminal/executor.ts` remain out of scope — confirmed unchanged by this plan (file not in `files_modified`), already flagged for resolution in Plan 02-06's executor rewrite.

## Issues Encountered

None beyond the two auto-fixed items documented above.

## User Setup Required

None — no external service configuration required.

## Known Stubs

None. Both `echo.ts` and `grep.ts` are real, complete implementations with no hardcoded placeholder values, no "coming soon" text, and no unwired data sources — they satisfy the plan's full behavior spec.

## Threat Flags

None beyond the plan's own pre-declared threat register (T-2-02 mitigated via `safeGrep()`'s `try/catch`; T-2-02b explicitly accepted per the plan's own disposition — no new surface introduced beyond what the plan already modeled). No new network endpoints, auth paths, or schema changes were introduced.

## Next Phase Readiness

- `echo` and `grep` are real, registrable `Command` implementations ready for Plan 02-06's `init.ts` registration step — no further changes needed to either file.
- `grep`'s single-function dual contract (`stdin`-priority-over-`args`) is the reference pattern any future pipe-consuming command (`wc`, per ROADMAP.md Phase 3) should follow.
- No blockers. `npm test` (56/56) and `npx astro check` (clean for every file this plan touched) both confirmed.

---
*Phase: 02-terminal-kernel*
*Completed: 2026-07-15*

## Self-Check: PASSED

- `src/lib/terminal/commands/core/echo.ts` — FOUND
- `src/lib/terminal/commands/core/echo.test.ts` — FOUND
- `src/lib/terminal/commands/core/grep.ts` — FOUND
- `src/lib/terminal/commands/core/grep.test.ts` — FOUND
- `.planning/phases/02-terminal-kernel/02-05-SUMMARY.md` — FOUND
- Commit `bea1b12` (test: echo RED) — FOUND in git log
- Commit `15444ad` (feat: echo GREEN) — FOUND in git log
- Commit `54de039` (test: grep RED) — FOUND in git log
- Commit `2c47b8e` (feat: grep GREEN) — FOUND in git log
- Commit `57d10bb` (docs: SUMMARY) — FOUND in git log
