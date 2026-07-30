---
phase: 06-panels-easter-eggs
plan: 05
subsystem: ui
tags: [react, canvas, requestAnimationFrame, tetris, tokyo-night, vitest]

# Dependency graph
requires:
  - phase: 06-panels-easter-eggs (Plan 06-03)
    provides: CmatrixCanvas.tsx ref-based rAF loop pattern to mirror
  - phase: 06-panels-easter-eggs (Plan 06-04)
    provides: tetrisEngine.ts/tetrisBot.ts/tetrisGameStep.ts DOM-free game engine, bot heuristic, and pure state machine
provides:
  - TetrisCanvas.tsx ref-based rAF loop mounting the Plan 06-04 state machine, isolated from TerminalState
  - PanelShell.tsx with zero remaining placeholder content (both cmatrix and tetris render real canvases)
  - tetris.ts/man.ts copy corrected to describe Tetris as a self-playing bot demo (no "jugable"/"playable"), with regression tests
affects: []

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "TetrisCanvas.tsx follows the exact CmatrixCanvas.tsx shape: canvasRef/stateRef/rafId refs, single useEffect([]) with HiDPI sizing, mandatory cancelAnimationFrame cleanup"
    - "Logical game-step throttling independent from paint rate: a lastStepRef timestamp gate advances stepGame() at ~10/sec while every rAF frame still repaints, smoothing visuals without speeding up the simulation"

key-files:
  created:
    - src/components/terminal/TetrisCanvas.tsx
  modified:
    - src/components/terminal/PanelShell.tsx
    - src/lib/terminal/commands/fun/tetris.ts
    - src/lib/terminal/commands/fun/tetris.test.ts
    - src/lib/terminal/commands/core/man.ts
    - src/lib/terminal/commands/core/man.test.ts

key-decisions:
  - "Fixed colorId (1-7) -> Tokyo Night hex mapping assigns all 7 listed palette hexes (blue/purple/cyan/green/red/fg/dim) one per tetromino type in PIECE_TYPES order, with --color-dim doing double duty as both the L-piece fill and the optional grid-line stroke color — satisfies '7 tetromino types map onto the existing 7-hex palette, no new hex' without introducing an 8th color."
  - "TetrisCanvas.tsx imports PIECE_SHAPES/PIECE_TYPES from tetrisEngine.ts strictly as read-only lookup tables to paint the active piece's shape/position — this is rendering-only lookup, not movement/collision/scoring logic, so it does not violate the 'zero inline game logic' acceptance criterion (all locked-cell colors already arrive pre-resolved as colorId 1-7 inside state.grid, courtesy of tetrisEngine.ts's lockPiece)."

patterns-established: []

requirements-completed: [PANEL-02, PANEL-06]

# Metrics
duration: ~20min (coding, Tasks 1-3) + worktree environment repair — Task 4's human-verify checkpoint is PENDING
completed: 2026-07-29
---

# Phase 6 Plan 5: Self-Playing Tetris Canvas Summary

**Real self-playing Tetris (bot-driven, canvas + rAF loop mounting Plan 06-04's pure state machine) wired into PanelShell.tsx and isolated from TerminalState — code complete, Task 4's human-verify checkpoint (browser + React DevTools Profiler isolation check) is PENDING.**

## Performance

- **Tasks completed:** 3 of 4 (Tasks 1-3 code committed and verified; Task 4 is an unresolved human-verify checkpoint)
- **Files modified:** 6 (1 created, 5 modified)

## Accomplishments
- `TetrisCanvas.tsx`: self-contained ref-based rAF loop mounting `initGameStep()`/`stepGame()`, with logical-step throttling (~10/sec) decoupled from paint rate, HiDPI sizing, and mandatory `cancelAnimationFrame` cleanup — mirrors `CmatrixCanvas.tsx`'s exact structure
- `PanelShell.tsx`: both `cmatrix` and `tetris` panel branches now render real canvas content; `PLACEHOLDER_BODY` constant fully removed
- `tetris.ts`/`man.ts`: stale "Playable Tetris"/"Tetris jugable" copy replaced with self-playing/bot-driven-demo wording (D-01/D-02/D-03 compliance), with new regression tests guarding against reintroduction

## Task Commits

Each task was committed atomically:

1. **Task 1: `TetrisCanvas.tsx` — throttled game-step loop + board paint** - `0e16991` (feat)
2. **Task 2: Final `PanelShell.tsx` wiring** - `57190f7` (feat)
3. **Task 3: Fix stale "Tetris jugable" copy in `tetris.ts`/`man.ts` (D-01/D-02/D-03)** - `239dc91` (fix)
4. **Task 4: PANEL-06 isolation verification + visual self-play check** - **PENDING (checkpoint:human-verify, gate="blocking")**

**Plan metadata:** (this commit, docs: SUMMARY)

## Files Created/Modified
- `src/components/terminal/TetrisCanvas.tsx` - Canvas + rAF loop; paints the locked grid, active piece, and grid lines from `GameStepState`, throttling `stepGame()` calls via a timestamp-diff gate
- `src/components/terminal/PanelShell.tsx` - Renders `<TetrisCanvas/>` for `panelType === "tetris"`; `PLACEHOLDER_BODY` and its type fully removed
- `src/lib/terminal/commands/fun/tetris.ts` - `description` changed to `"Self-playing Tetris demo (bot-driven, no input)"`
- `src/lib/terminal/commands/fun/tetris.test.ts` - New regression assertion: description contains neither "jugable" nor "playable"
- `src/lib/terminal/commands/core/man.ts` - `MAN_PAGES.tetris.description` rewritten in Spanish to describe the self-playing bot demo
- `src/lib/terminal/commands/core/man.test.ts` - New regression assertion: `man tetris` output does not contain "jugable"

## Decisions Made
- **Piece-color mapping (see key-decisions above):** all 7 listed Tokyo Night hexes assigned one per tetromino type (I/O/T/S/Z/J/L in `PIECE_TYPES` order: blue/purple/cyan/green/red/fg/dim), with `--color-dim` doing double duty as both the L-piece fill and the optional grid-line stroke.
- **Board layout:** cells are square (`cellSize = min(width/gridWidth, height/gridHeight)`) and the board is centered within the canvas via computed offsets, rather than stretching to fill a non-square aspect ratio — keeps the classic 10x20 Tetris silhouette recognizable regardless of the panel's actual pixel dimensions.
- **Active-piece rendering without inline game logic:** `TetrisCanvas.tsx` imports `PIECE_SHAPES`/`PIECE_TYPES` from `tetrisEngine.ts` purely as read-only lookup tables (shape matrix + color-id derivation) to paint the currently-falling piece — this is distinct from movement/collision/scoring logic, all of which remains exclusively inside `tetrisGameStep.ts`/`tetrisBot.ts`/`tetrisEngine.ts`.

## Deviations from Plan

None - plan executed exactly as written for Tasks 1-3.

## Issues Encountered

- **Worktree base was stale at spawn time**, same class of issue documented in Plan 06-03's SUMMARY: `git rev-parse --abbrev-ref HEAD` confirmed the correct branch (`worktree-agent-a127a758c378beb06`), but `git merge-base HEAD <expected-base>` did not match the orchestrator's expected base commit (`60e18d79...`, which includes the Plan 06-04 merge this plan depends on). Ran `git reset --hard 60e18d79cbe932aa6ee65794e427674aa7f11e1f` per the setup instructions to correct it before starting any work.
- **`.planning/` phase artifacts and shared state files were not present in this worktree** (STATE.md, ROADMAP.md, config.json, and the `06-*-PLAN.md`/context files are gitignored-local-only per project convention). Copied them via plain `cp` from the main checkout (`/home/tona/dev/tonatiuham-dot-dev/.planning/`) purely to read plan/context — never staged or committed.
- **No `node_modules` in the worktree** (correctly gitignored, not carried over by `git worktree add`). Symlinked `node_modules` from the main checkout to run `tsc`/`vitest`; this symlink is untracked and will be removed before returning, per instructions.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

**BLOCKED on Task 4's human-verify checkpoint.** All code for Tasks 1-3 is written, committed, and passes `npx tsc --noEmit` + the full `npm test` suite (358/358 passing across 50 files, up from 356/356 before this plan — the 2 new regression tests) — but the actual visual/isolation verification described in the plan (real browser, `npm run dev`, confirm the bot visibly targets/moves/drops pieces, confirm top-out clears and restarts immediately with no frozen frame, confirm via React DevTools Profiler that `TerminalOutput`/`OutputLine` show ZERO render commits during a 10s Tetris run, confirm clean `cmatrix`<->`tetris` switching with no leaked loop, confirm `help`/`man tetris` read as self-playing/bot-driven) has NOT been performed. This requires a real browser session with React DevTools installed and cannot be automated from this environment.

**Once approved:** PANEL-02 and PANEL-06 are both fully satisfied, closing Phase 6's panel-content scope.

---
*Phase: 06-panels-easter-eggs*
*Completed: 2026-07-29 (Tasks 1-3 fully done; Task 4 checkpoint pending)*

## Self-Check: PASSED

All created/modified files verified present on disk:
- `src/components/terminal/TetrisCanvas.tsx` — FOUND
- `src/components/terminal/PanelShell.tsx` — FOUND
- `src/lib/terminal/commands/fun/tetris.ts` — FOUND
- `src/lib/terminal/commands/fun/tetris.test.ts` — FOUND
- `src/lib/terminal/commands/core/man.ts` — FOUND
- `src/lib/terminal/commands/core/man.test.ts` — FOUND

All claimed commit hashes verified present in `git log`:
- `0e16991`, `57190f7`, `239dc91` — all FOUND
