---
phase: 04-pager-level-2-commands
plan: 02
subsystem: ui
tags: [react, useReducer, terminal, pager, vitest]

requires:
  - phase: 03-react-ui-level-1-commands
    provides: terminalReducer.ts (APPEND_LINES/CLEAR/PUSH_HISTORY), useTerminal.ts hook, CommandResult union
provides:
  - PagerData interface + OPEN_PAGER/CLOSE_PAGER reducer actions on TerminalState
  - useTerminal.ts routing of kind:'pager' CommandResult to OPEN_PAGER, exposing pagerOpen/closePager
  - formatPagerStatusBar.ts pure status-bar text formatter
  - pagerKeyMapping.ts pure keydown-to-PagerAction mapping
affects: [04-03-pager-ui-component, 04-04-pager-integration-checkpoint]

tech-stack:
  added: []
  patterns:
    - "Reducer field extension via spread: new state fields added alongside existing ones without touching unrelated cases"
    - "Early-return routing in hook submit(): a CommandResult kind branch can short-circuit before the generic commandResultToLines/APPEND_LINES path runs"
    - "Pure logic extraction for DOM-adjacent behavior: status-bar formatting and key-to-action mapping split into dependency-free modules so they're unit-testable without @testing-library/react or jsdom"

key-files:
  created:
    - src/components/terminal/formatPagerStatusBar.ts
    - src/components/terminal/formatPagerStatusBar.test.ts
    - src/components/terminal/pagerKeyMapping.ts
    - src/components/terminal/pagerKeyMapping.test.ts
  modified:
    - src/components/terminal/hooks/terminalReducer.ts
    - src/components/terminal/hooks/terminalReducer.test.ts
    - src/components/terminal/hooks/useTerminal.ts

key-decisions:
  - "commandResultToLines' pager branch returns [] rather than throwing or being removed — kept only for TypeScript switch exhaustiveness since useTerminal.ts now intercepts kind:'pager' before this function is ever called"
  - "No test file added for useTerminal.ts's new pager-routing branch — consistent with the existing project convention of not testing useReducer/useEffect-driven hooks without @testing-library/react + jsdom (a new devDependency decision explicitly out of this plan's scope per 04-RESEARCH.md)"

patterns-established:
  - "Pure, DOM-free logic modules (formatPagerStatusBar, pagerKeyMapping) live directly under src/components/terminal/ (not hooks/) since they have no React dependency of their own — future Pager.tsx/usePagerKeys.ts import them directly"

requirements-completed: [N2-05, N2-06]

duration: 10min
completed: 2026-07-18
---

# Phase 04 Plan 02: Pager State Layer + Pure Logic Extraction Summary

**Wired `OPEN_PAGER`/`CLOSE_PAGER` into terminalReducer.ts and useTerminal.ts, and extracted two pure, independently-tested functions (`formatPagerStatusBar`, `mapKeyToPagerAction`) for Plan 04-03's `Pager.tsx` to consume without inventing state shape or logic mid-component.**

## Performance

- **Duration:** ~10 min
- **Started:** 2026-07-18T20:39:00Z (approx.)
- **Completed:** 2026-07-18T20:42:37Z
- **Tasks:** 3
- **Files modified:** 7 (3 modified, 4 created)

## Accomplishments
- `TerminalState.pagerOpen: PagerData | null` plus `OPEN_PAGER`/`CLOSE_PAGER` actions, fully unit-tested for field isolation (doesn't touch `lines`/`nextLineId`/`commandHistory`)
- `useTerminal.ts`'s `submit()` now short-circuits any `kind: 'pager'` `CommandResult` into `OPEN_PAGER` before scrollback rendering ever runs, and exposes `pagerOpen`/`closePager` on `UseTerminalResult`
- Two new pure, dependency-free modules ready for Plan 04-03: `formatPagerStatusBar` (exact spec-literal status bar text) and `mapKeyToPagerAction` (full pager navigation key table: j/k/arrows, space/b/PageDown/PageUp, g/G, q/Escape)

## Task Commits

Each task was committed atomically:

1. **Task 1: terminalReducer.ts — PagerData type + OPEN_PAGER/CLOSE_PAGER** - `f69f449` (feat)
2. **Task 2: useTerminal.ts — route 'pager' results to OPEN_PAGER** - `020df88` (feat)
3. **Task 3: formatPagerStatusBar.ts + pagerKeyMapping.ts (pure functions)** - `46a90da` (feat)

**Plan metadata:** (this commit)

## Files Created/Modified
- `src/components/terminal/hooks/terminalReducer.ts` - Added `PagerData`, `pagerOpen` state field, `OPEN_PAGER`/`CLOSE_PAGER` actions/cases; pager branch of `commandResultToLines` now returns `[]`
- `src/components/terminal/hooks/terminalReducer.test.ts` - Updated pager-branch test, added `OPEN_PAGER`/`CLOSE_PAGER` isolation test, fixed a literal `TerminalState` object missing the new `pagerOpen` field
- `src/components/terminal/hooks/useTerminal.ts` - Routes `kind: 'pager'` results to `OPEN_PAGER` with an early return; exposes `pagerOpen`/`closePager`
- `src/components/terminal/formatPagerStatusBar.ts` - Pure status-bar text formatter
- `src/components/terminal/formatPagerStatusBar.test.ts` - Two cases: spec-literal example + single-line 100% edge case
- `src/components/terminal/pagerKeyMapping.ts` - Pure keydown-key → `PagerAction` mapping
- `src/components/terminal/pagerKeyMapping.test.ts` - One test per mapped key pair + unmapped-key → `null` case

## Decisions Made
- Kept the dead `pager` case in `commandResultToLines` returning `[]` (not removed) purely for TypeScript switch exhaustiveness, since `useTerminal.ts` now always intercepts `kind: 'pager'` earlier in the flow — documented via comment in the source.
- No test added for `useTerminal.ts`'s hook body itself (matches existing project convention — no `@testing-library/react`/jsdom dependency yet, per 04-RESEARCH.md's Validation Architecture note). Correctness is covered by `terminalReducer.test.ts` (dispatch behavior) plus `npx astro check` (type safety) plus the browser checkpoint planned in 04-04.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed missing `pagerOpen` field in a literal `TerminalState` test object**
- **Found during:** Task 2 (`npx astro check` acceptance criterion)
- **Issue:** Task 1 added a required `pagerOpen: PagerData | null` field to `TerminalState`. `terminalReducer.test.ts`'s `CLEAR` test constructed a `TerminalState` object literal (bypassing `initialTerminalState`) that predated this field, so `npx astro check` failed with `ts(2741): Property 'pagerOpen' is missing`.
- **Fix:** Added `pagerOpen: null` to that literal.
- **Files modified:** `src/components/terminal/hooks/terminalReducer.test.ts`
- **Verification:** `npx astro check` → 0 errors; `npx vitest run` full suite → 234/234 passing
- **Committed in:** `020df88` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (blocking type error)
**Impact on plan:** Necessary for `npx astro check` to pass per Task 2's own acceptance criteria. No scope creep — one-line fix to an existing test fixture.

## Issues Encountered
None beyond the deviation documented above.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Plan 04-03 (`Pager.tsx`) can consume `PagerData`, `pagerOpen`/`closePager`, `formatPagerStatusBar`, and `mapKeyToPagerAction` directly — no state shape or pure-logic decisions remain for it to make.
- Full test suite (234 tests) and `npx astro check` both green at the end of this plan.
- No blockers identified for 04-03/04-04.

---
*Phase: 04-pager-level-2-commands*
*Completed: 2026-07-18*

## Self-Check: PASSED

All created/modified files verified present; all three task commit hashes (`f69f449`, `020df88`, `46a90da`) verified present in git log.
