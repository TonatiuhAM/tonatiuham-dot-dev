---
phase: 05-mobile-ux
plan: 03
subsystem: ui
tags: [reducer, useReducer, terminal-state, panel, react]

# Dependency graph
requires:
  - phase: 05-mobile-ux
    provides: "Plan 05-02's mobile-detection/keyboard-inset hooks and OPEN_PAGER/CLOSE_PAGER reducer precedent that this plan's OPEN_PANEL/CLOSE_PANEL mirrors"
provides:
  - "panelKeyMapping.ts: pure mapKeyToPanelAction(key) -> \"close\" | null (q/Esc only, PANEL-05)"
  - "computeSwipeClose.ts: pure computeSwipeClose(startY, currentY, thresholdPx=60) -> boolean swipe-past-threshold decision (MOB-06/07 groundwork)"
  - "terminalReducer.ts: PanelData type, activePanel state field, OPEN_PANEL/CLOSE_PANEL actions with single-slot-replace semantics (PANEL-03)"
  - "useTerminal.ts: intercepts { kind: \"panel\" } CommandResult before commandResultToLines, dispatching OPEN_PANEL; exposes activePanel/closePanel (PANEL-07)"
affects: [05-mobile-ux plan 04 (PanelShell.tsx UI rendering)]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Panel state mirrors pager state exactly: single-slot TerminalState field + OPEN_*/CLOSE_* action pair + useTerminal interception before the generic commandResultToLines fallback"
    - "commandResultToLines's \"pager\"/\"panel\" cases are both now intentional dead code (kept only for TypeScript switch exhaustiveness) — real routing happens earlier in useTerminal.submit()"

key-files:
  created:
    - src/components/terminal/panelKeyMapping.ts
    - src/components/terminal/panelKeyMapping.test.ts
    - src/components/terminal/computeSwipeClose.ts
    - src/components/terminal/computeSwipeClose.test.ts
  modified:
    - src/components/terminal/hooks/terminalReducer.ts
    - src/components/terminal/hooks/terminalReducer.test.ts
    - src/components/terminal/hooks/useTerminal.ts

key-decisions:
  - "60px chosen as computeSwipeClose's default threshold (RESEARCH.md Assumption A2 notes no locked spec value exists) — strict > excludes the exact-threshold boundary"
  - "OPEN_PANEL is a plain-assignment replace (no 'already open' branching) — matches OPEN_PAGER's precedent and directly implements PANEL-03's single-slot-never-stacks requirement"

patterns-established:
  - "Pattern: any future overlay/panel kind added to CommandResult should follow the same three-step wiring — add a state field + action pair to terminalReducer, intercept the CommandResult kind in useTerminal.submit() before commandResultToLines, return [] from that kind's commandResultToLines case"

requirements-completed: [PANEL-07, PANEL-03, PANEL-05]

# Metrics
duration: 25min
completed: 2026-07-20
---

# Phase 5 Plan 3: Panel State Layer Summary

**Extended terminalReducer with real `activePanel` state (single-slot replace) and wired useTerminal to intercept `{ kind: "panel" }` results, plus two new pure helpers (`panelKeyMapping.ts`, `computeSwipeClose.ts`) ready for Plan 05-04's PanelShell.tsx UI.**

## Performance

- **Duration:** ~25 min
- **Tasks:** 2 completed
- **Files modified:** 7 (4 created, 3 modified)

## Accomplishments
- `panelKeyMapping.ts`/`computeSwipeClose.ts` — two dependency-free, fully-tested pure functions matching `pagerKeyMapping.ts`/`computePagerScroll.ts`'s established template
- `terminalReducer.ts` now has real `PanelData`/`activePanel`/`OPEN_PANEL`/`CLOSE_PANEL` state, replacing the Phase-3 placeholder-text stub
- `useTerminal.ts` intercepts `{ kind: "panel" }` the same way it already intercepts `{ kind: "pager" }`, exposing `activePanel`/`closePanel` for Plan 05-04's `PanelShell.tsx`
- Full test suite (280 tests, 42 files) green with zero regressions; `astro check` clean (0 errors/warnings)

## Task Commits

Each task was committed atomically (TDD RED/GREEN pairs):

1. **Task 1: Pure panel key-mapping and swipe-close threshold functions** — `4c88033` (test, RED) then `875e6cd` (feat, GREEN)
2. **Task 2: Panel state in terminalReducer + useTerminal interception** — `2d8e083` (test, RED) then `2be4737` (feat, GREEN)

_TDD tasks each had a verified RED phase: implementation files were moved aside, tests confirmed to fail on missing modules/wrong assertions, then restored and re-run to confirm GREEN before the feat commit._

## Files Created/Modified
- `src/components/terminal/panelKeyMapping.ts` - Pure `mapKeyToPanelAction(key)`, q/Esc → "close", everything else → null
- `src/components/terminal/panelKeyMapping.test.ts` - 2 tests covering both mapped keys and the unmapped-key null case
- `src/components/terminal/computeSwipeClose.ts` - Pure `computeSwipeClose(startY, currentY, thresholdPx=60)` swipe-past-threshold boolean
- `src/components/terminal/computeSwipeClose.test.ts` - 5 tests covering pass/fail/boundary/upward-swipe/custom-threshold cases
- `src/components/terminal/hooks/terminalReducer.ts` - Added `PanelData` type, `activePanel` state field, `OPEN_PANEL`/`CLOSE_PANEL` actions/cases; updated `commandResultToLines`'s `"panel"` case to return `[]` (dead code precedent matching `"pager"`)
- `src/components/terminal/hooks/terminalReducer.test.ts` - Updated the stale placeholder-line panel test to assert `[]`; added `describe("OPEN_PANEL / CLOSE_PANEL", ...)` block with an open/close round-trip test and a single-slot-replace test (cmatrix → tetris leaves only tetris active)
- `src/components/terminal/hooks/useTerminal.ts` - Added `activePanel`/`closePanel` to `UseTerminalResult`; added `if (result.kind === "panel")` interception dispatching `OPEN_PANEL` before the generic `commandResultToLines` fallback

## Decisions Made
- 60px default swipe threshold for `computeSwipeClose` (no locked spec value existed per RESEARCH.md Assumption A2); strict `>` comparison so an exact-threshold delta does NOT trigger close
- `OPEN_PANEL`'s reducer case is a single plain-assignment line with no "already open" branch — the single-slot-replace requirement (PANEL-03) is satisfied automatically by object-spread replacement, verified explicitly by a dedicated reducer test (open cmatrix, then open tetris, assert only tetris remains)

## Deviations from Plan

None - plan executed exactly as written. All acceptance criteria (grep checks for `OPEN_PANEL`/`activePanel` in `useTerminal.ts`, full `npm test` pass, zero-import source files) verified directly.

## Issues Encountered
- `node_modules` was not present in this fresh worktree checkout (expected per worktree isolation — `.gitignore`'d and not carried over from `git worktree add`); resolved with `npm ci` before running any tests, per the parallel-execution setup note.
- `.planning/` (containing PLAN.md, STATE.md, config.json) is gitignored in this repo (intentional per project convention) and therefore not present in the worktree checkout — PLAN.md and STATE.md were read directly from the main repo checkout path (`/home/tona/dev/tonatiuham-dot-dev/.planning/`) since that content is identical across worktree and main (no local mutations to those files were needed or made).

## Next Phase Readiness
- Plan 05-04's `PanelShell.tsx` has everything it needs from this plan: a fully-tested `activePanel`/`closePanel` state pair from `useTerminal`, plus two ready-to-consume pure helpers (`panelKeyMapping.ts` for keyboard close, `computeSwipeClose.ts` for the mobile swipe-down gesture)
- No blockers. `cmatrix`/`tetris` commands already return `{ kind: "panel", panelType }` from the kernel (confirmed unchanged, zero kernel-side changes needed this plan) and now correctly populate `activePanel` instead of falling into the old placeholder scrollback line.

---
*Phase: 05-mobile-ux*
*Completed: 2026-07-20*

## Self-Check: PASSED

All 8 created/modified files confirmed present on disk. All 5 commit hashes (4c88033, 875e6cd, 2d8e083, 2be4737, 67eea0d) confirmed present in git log.
