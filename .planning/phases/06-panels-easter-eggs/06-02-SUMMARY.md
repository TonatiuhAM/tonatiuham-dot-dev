---
phase: 06-panels-easter-eggs
plan: 02
subsystem: terminal-commands
tags: [vitest, tdd, terminal-kernel, easter-eggs, react-hooks]

# Dependency graph
requires:
  - phase: 03-react-ui-level-1-commands
    provides: Command registry, CommandResult union, useTerminal.ts's submit() dispatch pipeline, help.ts's curated SECTIONS map
provides:
  - "sl, cowsay, sudo standalone easter-egg commands (EGG-01, EGG-02, EGG-03)"
  - "Generic CommandResult.frames field + scheduleFrames.ts timed-dispatch mechanism for any future timed-scrollback-animation command"
  - "sl/cowsay/sudo registered in init.ts and listed in help.ts's Easter Eggs section"
affects: [06-panels-easter-eggs (sibling plans wiring cmatrix/tetris panel content), any future command needing timed scrollback animation]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "CommandResult.frames: optional array-of-frame-arrays on the 'text' variant, generic (not sl-specific) — any command can drive timed scrollback appends"
    - "scheduleFrames(frames, dispatchFrame, intervalMs): DOM-free setTimeout fan-out, pure aside from timers, testable with vi.useFakeTimers()"
    - "useTerminal.ts's submit() frames-check inserted before commandResultToLines, mirroring the existing pager/panel early-return shape"

key-files:
  created:
    - src/lib/terminal/commands/fun/sl.ts
    - src/lib/terminal/commands/fun/sl.test.ts
    - src/lib/terminal/commands/fun/cowsay.ts
    - src/lib/terminal/commands/fun/cowsay.test.ts
    - src/lib/terminal/commands/fun/sudo.ts
    - src/lib/terminal/commands/fun/sudo.test.ts
    - src/components/terminal/hooks/scheduleFrames.ts
    - src/components/terminal/hooks/scheduleFrames.test.ts
  modified:
    - src/lib/terminal/commands/types.ts
    - src/lib/terminal/commands/init.ts
    - src/lib/terminal/commands/init.test.ts
    - src/lib/terminal/commands/core/help.ts
    - src/components/terminal/hooks/useTerminal.ts

key-decisions:
  - "TRAIN_LINES[0] has zero leading whitespace of its own so frame indentation alone drives the leading-space assertions in sl.test.ts"
  - "FRAME_COUNT=10, STEP=6 (Claude's discretion per CONTEXT.md — no locked frame count/character design)"
  - "scheduleFrames uses setTimeout for every frame including frame 0 (0ms delay), not a synchronous first call, matching the plan's literal action text"

patterns-established:
  - "Generic frames mechanism on CommandResult — future animated commands reuse this without a new CommandResult variant or reducer action type"

requirements-completed: [EGG-01, EGG-02, EGG-03]

# Metrics
duration: 20min
completed: 2026-07-29
---

# Phase 06 Plan 02: Standalone Easter Eggs (sl, cowsay, sudo) Summary

**Three standalone easter-egg commands (`sl`, `cowsay`, `sudo`) plus a generic, DOM-free `scheduleFrames` timed-dispatch mechanism wired into `useTerminal.ts`, `init.ts`, and `help.ts`.**

## Performance

- **Duration:** ~20 min
- **Started:** 2026-07-29T18:55:00-06:00 (approx.)
- **Completed:** 2026-07-29T19:02:30-06:00
- **Tasks:** 3
- **Files modified:** 13

## Accomplishments
- `sl` animates a classic ASCII locomotive across 10 frames, sliding from off-screen-right to the left margin (D-06), via a new command-agnostic `CommandResult.frames` field
- `cowsay <mensaje>` draws the classic cowsay cow with a message-sized speech bubble (D-07); no-argument case returns the locked `cowsay: falta el mensaje` error
- `sudo <algo>` always returns the locked sudoers-denial message verbatim, regardless of arguments
- `scheduleFrames.ts`: reusable, DOM-free `setTimeout`-based fan-out helper, tested with `vi.useFakeTimers()` — any future command returning `frames` gets timed scrollback animation for free
- All three commands registered in `init.ts` and listed under `help`'s "Easter Eggs" section (now: `cmatrix`, `tetris`, `sl`, `cowsay`, `sudo`)

## Task Commits

Each task was committed atomically (TDD: test → feat per task):

1. **Task 1: `types.ts` frames field + `sl.ts`** - `8a552f3` (test), `f5b74c4` (feat)
2. **Task 2: `cowsay.ts` + `sudo.ts`** - `ba4ef88` (test), `51aa61a` (feat)
3. **Task 3: `scheduleFrames.ts` + wiring** - `e7cc252` (test), `ccc442c` (feat)

## Files Created/Modified
- `src/lib/terminal/commands/fun/sl.ts` - `TRAIN_LINES`/`TRAIN_FRAMES` (10-frame locomotive slide) + `sl` Command
- `src/lib/terminal/commands/fun/sl.test.ts` - frame count, shape, leftward-movement assertions
- `src/lib/terminal/commands/fun/cowsay.ts` - classic cow art + message-sized speech bubble
- `src/lib/terminal/commands/fun/cowsay.test.ts` - missing-message error, bubble sizing, multi-word join
- `src/lib/terminal/commands/fun/sudo.ts` - locked sudoers-denial message, ignores all args
- `src/lib/terminal/commands/fun/sudo.test.ts` - locked-message assertions regardless of args
- `src/components/terminal/hooks/scheduleFrames.ts` - DOM-free timed-dispatch helper for `CommandResult.frames`
- `src/components/terminal/hooks/scheduleFrames.test.ts` - fake-timer dispatch-timing/payload assertions
- `src/lib/terminal/commands/types.ts` - added optional `frames?: { text; variant }[][]` to `CommandResult`'s `"text"` variant
- `src/lib/terminal/commands/init.ts` - registers `sl`, `cowsay`, `sudo`
- `src/lib/terminal/commands/init.test.ts` - updated exact-catalog assertion for the 3 new commands
- `src/lib/terminal/commands/core/help.ts` - "Easter Eggs" section now lists all 5 commands
- `src/components/terminal/hooks/useTerminal.ts` - `submit()` checks `result.frames` before `commandResultToLines`, dispatching via `scheduleFrames`

## Decisions Made
- `TRAIN_LINES[0]` deliberately has zero leading whitespace so the frame indentation prefix alone determines the leading-space count checked by `sl.test.ts` (frame 0 = maximally indented/off-screen, last frame = 0)
- `FRAME_COUNT = 10`, `STEP = 6` chosen at Claude's discretion (CONTEXT.md explicitly leaves exact frame count/character design open, only requiring `>= 5` frames and a visible leftward slide)
- `scheduleFrames` dispatches frame 0 via `setTimeout(fn, 0)` rather than a synchronous call — keeps every frame going through the identical mechanism instead of special-casing the first one; verified this matches "immediately" in practice by advancing fake timers by `0`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Updated `init.test.ts`'s exact-catalog assertion**
- **Found during:** Task 3 (registry/help wiring)
- **Issue:** `init.test.ts` asserts the *exact* list of registered command names; adding `sl`/`cowsay`/`sudo` (as required by this plan's Task 3) broke that pre-existing test since it was not itself part of the plan's file list
- **Fix:** Added `"sl"`, `"cowsay"`, `"sudo"` to the expected sorted-name array in `init.test.ts`
- **Files modified:** `src/lib/terminal/commands/init.test.ts`
- **Verification:** `npm test` — full suite green (300/300)
- **Committed in:** `ccc442c` (Task 3 commit)

---

**Total deviations:** 1 auto-fixed (Rule 1 — pre-existing exact-match test required updating for the plan's intended registry change)
**Impact on plan:** Necessary consequence of the plan's own Task 3 instructions; no scope creep.

## Issues Encountered
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- `sl`, `cowsay`, `sudo` fully wired and covered by tests; `npm test` (300/300) and `npx tsc --noEmit` both pass; `npm run build` succeeds
- Manual smoke-test (typing `sl`/`cowsay hola mundo`/`cowsay`/`sudo rm -rf /`/`help` in `npm run dev`) not performed in this automated session — recommend a quick visual check before considering EGG-01/02/03 fully closed end-to-end
- No blockers for sibling plans (06-01, 06-03, 06-04) — this plan's files (`fun/sl.ts`, `fun/cowsay.ts`, `fun/sudo.ts`, `scheduleFrames.ts`, `init.ts`, `help.ts`, `useTerminal.ts`) are additive and do not touch `PanelShell.tsx`, VFS trap content, or `build-tree.ts`

---
*Phase: 06-panels-easter-eggs*
*Completed: 2026-07-29*

## Self-Check: PASSED

- All 8 created files verified present on disk (sl/cowsay/sudo + tests, scheduleFrames + test)
- All 6 task commits (8a552f3, f5b74c4, ba4ef88, 51aa61a, e7cc252, ccc442c) verified present in `git log`
- `npm test` (300/300) and `npx tsc --noEmit` both green at time of writing
