---
phase: quick-260719-s3w-less-standalone-file-argument
plan: 01
subsystem: terminal-commands
tags: [less, cat, vfs, pager, dual-mode, translateVfsError]

requires: []
provides:
  - "less <file> standalone mode: empty-stdin fallback resolves args[0] via ctx.vfs.cat and opens the raw pager"
affects: [terminal-commands, less-command, pager]

tech-stack:
  added: []
  patterns:
    - "stdin-first, args[0]-fallback, error-last precedence (grep/wc dual-mode pattern from Especificaciones/parser.md §5) applied to less"

key-files:
  created: []
  modified:
    - src/lib/terminal/commands/core/less.ts
    - src/lib/terminal/commands/core/less.test.ts

key-decisions:
  - "Reused cat.ts's exact ctx.vfs.cat() + translateVfsError() call/error-shaping pattern verbatim rather than introducing a new VFS read path, keeping the trust boundary identical to cat's already-accepted one"

requirements-completed: [D-01]

duration: 5min
completed: 2026-07-19
---

# Quick Task 260719-s3w: `less` standalone file-argument support Summary

**`less <file>` with no preceding pipe now opens the raw (unrendered) pager over that file's content, resolved via `ctx.vfs.cat()` + `translateVfsError()` exactly like `cat.ts`, while pipe-mode (non-empty stdin) is untouched.**

## Performance

- **Duration:** ~5 min
- **Tasks:** 2 (Task 1 followed RED→GREEN TDD, producing 2 commits; Task 2 was a verification-only full-suite run, no commit)
- **Files modified:** 2

## Accomplishments
- `less.ts` now checks `stdin` first (pipe-mode wins unconditionally), then falls back to `args[0]` resolved through the VFS when stdin is empty, then falls back to the original Spanish error when neither is present
- Standalone missing-file case produces a `translateVfsError`-shaped error identical in structure to `cat.ts`'s (`less: <file>: no existe el archivo o directorio`)
- Full Vitest suite (259 tests, 38 files) confirmed zero regressions, including the executor's pipeline-position guard for `less`

## Task Commits

Each task was committed atomically:

1. **Task 1: Add standalone file-argument fallback to less.ts** - `eb9f1e1` (test, RED) → `0cae9c1` (feat, GREEN)
2. **Task 2: Run full Vitest suite to confirm zero regressions** - no commit (verification-only, no files modified)

_Note: Task 1 (tdd="true") produced two commits: a failing-test commit (RED, adding the 2 new standalone-mode tests while keeping the 2 existing pipe-mode/empty-error tests unchanged) followed by the implementation commit (GREEN); no REFACTOR commit was needed._

## Files Created/Modified
- `src/lib/terminal/commands/core/less.ts` - `execute` now checks `stdin !== ""` first (unchanged pipe-mode pager), then `args[0]` via `ctx.vfs.cat(args[0])` + `translateVfsError(result.error)` mirroring `cat.ts`, then the original empty-input error as final fallback; top comment updated to describe the new fallback precedence
- `src/lib/terminal/commands/core/less.test.ts` - 2 existing tests (pipe-mode pager, empty-stdin-no-args error) kept verbatim; 2 new tests added (standalone valid file → pager with raw content and `filename: args[0]`, standalone missing file → translated not-found error)

## Decisions Made
- Reused `cat.ts`'s exact `ctx.vfs.cat()` + `translateVfsError()` pattern verbatim (same error-shaping ternary: `t.standalone ? t.message : \`less: ${filename}: ${t.message}\``) instead of writing new VFS-read logic, keeping this addition's trust boundary identical to `cat.ts`'s already-accepted one (per the plan's threat_model T-quick-01, disposition: accept)

## Deviations from Plan

None - plan executed exactly as written. All 4 test cases (2 regression, 2 new) matched the plan's `<behavior>` block exactly, including the `filename: args[0]` (not VFS-resolved) detail.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- `less` now fully matches the grep/wc dual-mode standalone/pipe-consumer pattern documented in `Especificaciones/parser.md` §5
- Full Vitest suite (259 tests, 38 files) green; executor's mid-pipe/redirect rejection guard for `less` confirmed untouched
- No blockers for future terminal-command work

---
*Quick task: 260719-s3w*
*Completed: 2026-07-19*

## Self-Check: PASSED

Both claimed files found on disk (`less.ts`, `less.test.ts`); both claimed commit hashes found in git log (`eb9f1e1`, `0cae9c1`).
