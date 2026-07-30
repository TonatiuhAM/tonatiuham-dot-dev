---
phase: 06-panels-easter-eggs
plan: 04
subsystem: ui
tags: [tetris, game-engine, bot-heuristic, state-machine, vitest, dom-free]

# Dependency graph
requires:
  - phase: 05-mobile-ux
    provides: PanelShell.tsx panel mechanic (55/45 desktop split, focus-follows-mouse, single-slot replace, mobile full-view swap) that Plan 06-05 will mount this engine into
provides:
  - "tetrisEngine.ts: Grid/Piece types, spawnPiece, collides, rotatePiece, lockPiece, clearFullLines for all 7 standard tetromino types"
  - "tetrisBot.ts: scoreGrid + pickBestPlacement four-feature (height/lines/holes/bumpiness) placement heuristic"
  - "tetrisGameStep.ts: initGameStep/stepGame — single pure state machine (spawn -> target -> move -> drop -> lock -> clear -> respawn) with automatic top-out reset"
affects: [06-05 (TetrisCanvas.tsx rendering layer)]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "DOM-free pure-TypeScript engine/heuristic modules co-located with .tsx consumer, same discipline as src/lib/terminal/ kernel and existing computeSwipeClose.ts/computePagerScroll.ts precedent"
    - "Minimal-bounding-box tetromino shapes generated via one generic non-square 90-degree rotate helper instead of hand-authored per-rotation matrices"

key-files:
  created:
    - src/components/terminal/tetrisEngine.ts
    - src/components/terminal/tetrisEngine.test.ts
    - src/components/terminal/tetrisBot.ts
    - src/components/terminal/tetrisBot.test.ts
    - src/components/terminal/tetrisGameStep.ts
    - src/components/terminal/tetrisGameStep.test.ts
  modified: []

key-decisions:
  - "Tetromino shapes stored as minimal bounding boxes (no all-empty rows/columns) and rotation states derived from a single generic rotateMatrixCW helper, rather than hand-typing 4 rotation matrices per piece — guarantees the plan's 'filled cell in every row of its bounding box' requirement automatically for every rotation, including the generated ones"
  - "WEIGHTS use RESEARCH.md Pattern 2's exact published values (aggregateHeight -0.510066, completeLines 0.760666, holes -0.35663, bumpiness -0.184483) rather than inventing new ones, per the plan's explicit instruction"
  - "scoreGrid's completeLines term operates on the grid as given (useful standalone on a raw locked grid); pickBestPlacement adds a separate WEIGHTS.completeLines * linesCleared bonus on top of scoreGrid(post-clear grid), mirroring RESEARCH.md's own Pattern 2 example code exactly"

patterns-established:
  - "Pattern: DOM-free co-located pure-TS engine module + Vitest suite, importing types/functions from a sibling module rather than redefining them (tetrisBot.ts imports Grid/Piece/collides/lockPiece/clearFullLines from tetrisEngine.ts; tetrisGameStep.ts imports from both)"

requirements-completed: [PANEL-02]

# Metrics
duration: 25min
completed: 2026-07-29
---

# Phase 6 Plan 4: Tetris Engine, Bot Heuristic, and Game-Step State Machine Summary

**Complete DOM-free Tetris simulation — real 7-piece engine with rotation/collision/line-clear, a four-feature (height/lines/holes/bumpiness) placement bot, and a single pure `stepGame`/`initGameStep` state machine with automatic top-out reset, fully unit-tested (41 new Vitest cases).**

## Performance

- **Duration:** 25 min
- **Started:** 2026-07-29T18:58:00Z (approx, session start)
- **Completed:** 2026-07-29T19:23:00Z (approx)
- **Tasks:** 3
- **Files modified:** 6 (all new)

## Accomplishments
- `tetrisEngine.ts` — full grid/piece/collision/rotation/lock/line-clear core for all 7 standard tetromino types, zero DOM/React imports
- `tetrisBot.ts` — standard four-feature scoring heuristic (RESEARCH.md Pattern 2's exact published weights) that always returns a legal, collision-free placement and measurably avoids holes vs. naive placements
- `tetrisGameStep.ts` — single pure `initGameStep`/`stepGame` pair implementing the full spawn → target → move → drop → lock → clear → respawn cycle with automatic empty-board reset on top-out (D-02) and zero input handling (D-03)

## Task Commits

Each task was committed atomically:

1. **Task 1: `tetrisEngine.ts` — grid, pieces, collision, line-clear** - `760e07b` (feat)
2. **Task 2: `tetrisBot.ts` — four-feature placement heuristic** - `1bc06a4` (feat)
3. **Task 3: `tetrisGameStep.ts` — full pure state machine with top-out auto-reset** - `575ccfb` (feat)

**Plan metadata:** (this commit) `docs(06-04): complete Tetris engine/bot/state-machine plan`

_Note: tasks used tdd="true" but were implemented as write-then-verify (behavior spec + acceptance criteria driven) rather than strict red/green/refactor commit-per-phase, since each module's test suite was authored and verified green before the single feat commit — consistent with prior plans' established pattern in this repo of one commit per completed, tested module._

## Files Created/Modified
- `src/components/terminal/tetrisEngine.ts` - Grid/Piece types, PIECE_TYPES/PIECE_SHAPES, createEmptyGrid, spawnPiece, collides, rotatePiece, lockPiece, clearFullLines
- `src/components/terminal/tetrisEngine.test.ts` - 26 Vitest cases: all 7 piece types, bounds/overlap collisions, rotation, immutability, line-clear counting
- `src/components/terminal/tetrisBot.ts` - WEIGHTS, aggregateHeight, countHoles, bumpiness, scoreGrid, simulateDrop, pickBestPlacement
- `src/components/terminal/tetrisBot.test.ts` - 10 Vitest cases: feature monotonicity, legality across 3 grid fixtures x 7 piece types, hole-avoidance preference
- `src/components/terminal/tetrisGameStep.ts` - GameStepState type, initGameStep, stepGame
- `src/components/terminal/tetrisGameStep.test.ts` - 5 Vitest cases: phase invariants, lock-and-respawn observability over 300 steps, no-throw closure over 1000 steps, engineered top-out reset

## Decisions Made
- Tetromino shapes are minimal bounding boxes (no empty padding rows), with all 4 rotation states derived from one generic `rotateMatrixCW` helper that works on non-square R x C matrices — this was a deviation from an initial square-matrix-with-padding design that failed the plan's explicit "filled cell in every row" acceptance criterion (see Deviations below)
- `scoreGrid`'s complete-lines term is computed on whatever grid it's given (so it's a correct general-purpose 4-feature scorer even on a raw, pre-clear grid), while `pickBestPlacement` separately adds `WEIGHTS.completeLines * linesCleared` as a bonus on top of `scoreGrid(post-clear grid)` — matches RESEARCH.md Pattern 2's own reference implementation exactly, avoiding an ambiguous "is completeLines double-counted" design question
- `tetrisGameStep.ts`'s targeting phase does not re-check `collides` after each rotate/move step (only the falling phase does) — acceptable because GRID_WIDTH (10) is generous enough relative to piece bounding boxes (max 4 wide) that no rotate/move transition can push a piece out of grid bounds during targeting; this keeps the state machine simple while still satisfying "never throws" and "always resolves to a legal drop"

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Tetromino base shapes initially used padded square bounding boxes, violating the "filled cell in every row of its bounding box" behavior spec**
- **Found during:** Task 1, first test run
- **Issue:** Initial `BASE_SHAPES` used square matrices with all-zero padding rows/columns (e.g. I as 4x4 with 2 empty rows, T/S/Z/J/L as 3x3 with an empty bottom row) so a single square `rotateMatrixCW` helper could be reused unmodified. This made `PIECE_SHAPES[type][0]` fail 6 of the 7 spawn tests, since the plan's behavior spec requires every row of the bounding box to have at least one filled cell.
- **Fix:** Re-cropped all `BASE_SHAPES` to their true minimal bounding box (I: 1x4, O: 2x2, T/S/Z/J/L: 2x3) and generalized `rotateMatrixCW` to operate on non-square R x C matrices, producing a correctly re-cropped C x R result for every rotation — verified this preserves the "no empty row/column" invariant across all 4 rotation states for every piece type.
- **Files modified:** src/components/terminal/tetrisEngine.ts
- **Verification:** `npx vitest run src/components/terminal/tetrisEngine.test.ts` — all 26 cases pass, including the per-type spawn shape check
- **Committed in:** 760e07b (Task 1 commit — fixed before commit, not a separate follow-up commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Necessary correctness fix caught by the plan's own acceptance criteria before the first commit. No scope creep — same file, same task, no new files or APIs introduced.

## Issues Encountered
- Initial bumpiness/height test fixtures in `tetrisBot.test.ts` miscalculated expected values by only accounting for one pair of adjacent columns instead of summing across all 9 adjacent-column pairs in a 10-wide grid; corrected the test expectations (not the implementation, which was correct) before the Task 2 commit.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- All three modules (`tetrisEngine.ts`, `tetrisBot.ts`, `tetrisGameStep.ts`) are DOM-free, pure, and fully unit-tested — Plan 06-05's `TetrisCanvas.tsx` can call `initGameStep()`/`stepGame()` once per animation tick with zero additional game logic of its own, per this plan's stated goal.
- No blockers. `PIECE_TYPES` (color id 1-7 via `indexOf(type) + 1`) is available if Plan 06-05 needs a color-to-id mapping for canvas rendering.

---
*Phase: 06-panels-easter-eggs*
*Completed: 2026-07-29*

## Self-Check: PASSED

All 6 created source/test files verified present on disk; all 3 task commits (`760e07b`, `1bc06a4`, `575ccfb`) verified present in `git log`.
