---
phase: 06-panels-easter-eggs
plan: 03
subsystem: ui
tags: [react, canvas, requestAnimationFrame, tokyo-night, vitest]

# Dependency graph
requires:
  - phase: 05-mobile-ux
    provides: PanelShell.tsx shell mechanic (open/close/focus/swipe) with a locked placeholder body
provides:
  - matrixRain.ts pure engine (createMatrixRainState/tickMatrixRain/paintMatrixRain)
  - CmatrixCanvas.tsx ref-based rAF loop component
  - PanelShell.tsx wired to render real cmatrix content instead of placeholder text
affects: [06-05 (tetris panel content, same PanelShell.tsx insertion point)]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Ref-based canvas + rAF loop isolated from React state (RESEARCH.md Pattern 1) — all per-frame mutable state in useRef, cancelAnimationFrame in effect cleanup"
    - "Pure DOM-free engine module co-located with its .tsx consumer (matrixRain.ts next to CmatrixCanvas.tsx), matching the existing computeSwipeClose.ts/computePagerScroll.ts precedent"

key-files:
  created:
    - src/components/terminal/matrixRain.ts
    - src/components/terminal/matrixRain.test.ts
    - src/components/terminal/CmatrixCanvas.tsx
  modified:
    - src/components/terminal/PanelShell.tsx
    - src/styles/theme.css

key-decisions:
  - "Resolved a directional contradiction in PLAN.md between the <action> text (rng() > 0.975 resets) and the <behavior> block's literal test cases (rng()=0 must reset, rng()=1 must not) by implementing reset as rng() < 0.025 — preserves the same ~2.5% rare-reset probability from RESEARCH.md Pattern 3 for real Math.random() usage while matching the plan's explicit testable behavior."

patterns-established:
  - "Canvas game/animation loops in this codebase: pure engine .ts (DOM-free, unit-tested) + thin .tsx wrapper owning only the canvasRef/rafId/useEffect plumbing."

requirements-completed: [PANEL-01]

# Metrics
duration: ~15min (coding) + worktree environment repair (see Issues Encountered)
completed: 2026-07-29
---

# Phase 6 Plan 3: Cmatrix Canvas Animation Summary

**Canvas-based matrix-rain animation (Tokyo Night green) wired into PanelShell.tsx via a ref-driven requestAnimationFrame loop, isolated from TerminalState — code complete, Task 3's human-verify checkpoint is PENDING.**

## Performance

- **Tasks completed:** 2 of 3 (Task 3's code changes are committed; the checkpoint itself is unresolved)
- **Files modified:** 5

## Accomplishments
- `matrixRain.ts`: pure, DOM-free column-tick/reset engine with an injectable `rng` for deterministic testing, plus the one function (`paintMatrixRain`) allowed to touch the Canvas 2D API
- `CmatrixCanvas.tsx`: self-contained ref-based rAF loop component with HiDPI sizing and mandatory `cancelAnimationFrame` cleanup
- `PanelShell.tsx` + `theme.css`: `cmatrix` panel now renders the real canvas instead of the locked placeholder text, with the flex-fill fix needed for the canvas to actually occupy the panel body

## Task Commits

Each task was committed atomically (Task 1 followed RED → GREEN per `tdd="true"`):

1. **Task 1 (RED): matrixRain.ts failing test suite** - `752ae98` (test)
2. **Task 1 (GREEN): matrixRain.ts pure engine implementation** - `21a7f92` (feat)
3. **Task 2: CmatrixCanvas.tsx ref-based rAF loop** - `1bd9c28` (feat)
4. **Task 3 (code only, checkpoint pending): wire into PanelShell.tsx + theme.css** - `aa0c57b` (feat)

**Plan metadata:** (this commit, docs: SUMMARY)

## Files Created/Modified
- `src/components/terminal/matrixRain.ts` - Pure engine: `createMatrixRainState`, `tickMatrixRain`, `paintMatrixRain`, `MATRIX_GREEN` (#9ece6a)
- `src/components/terminal/matrixRain.test.ts` - 9 unit tests covering column derivation, tick/reset determinism (fixed rng), and dominant-color/paint-call assertions
- `src/components/terminal/CmatrixCanvas.tsx` - Canvas + rAF loop, HiDPI sizing, cleanup on unmount
- `src/components/terminal/PanelShell.tsx` - Renders `<CmatrixCanvas/>` for `panelType === "cmatrix"`; `PLACEHOLDER_BODY` narrowed to `Record<"tetris", string>`
- `src/styles/theme.css` - `.panel-shell-body` flex-fill fix (Pitfall 6) + new `.panel-canvas` rule

## Decisions Made
- **rng threshold direction fix (see key-decisions above):** implemented `rng() < 0.025` instead of the plan's literal `rng() > 0.975`, to satisfy the plan's own explicit `<behavior>` test cases (fixed rng=0 always resets, fixed rng=1 never resets) while preserving the same real-world rarity RESEARCH.md intended.
- Head/tail color split in `paintMatrixRain`: bright `--color-fg` head glyph one row above a `--color-green` (`#9ece6a`) glyph at the current row — dominant visible tone is green per D-04, embellishment left to Claude's discretion per the plan.
- Non-null assertions (`canvas!`, `ctx!`) used inside `CmatrixCanvas.tsx`'s nested `frame()` function — TypeScript's control-flow narrowing from the enclosing early-return guards does not carry into a nested function declaration; documented inline.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed rng() reset-threshold direction contradiction in matrixRain.ts**
- **Found during:** Task 1 (writing the failing test suite from the plan's `<behavior>` block)
- **Issue:** PLAN.md's `<action>` text specifies `rng() > 0.975` triggers reset (copied verbatim from RESEARCH.md Pattern 3's example), but the same task's `<behavior>` block explicitly requires the opposite: a fixed `rng` always returning `0` must reset every past-bottom column, and a fixed `rng` always returning `1` must never reset. These two are mutually exclusive for any single comparison operator.
- **Fix:** Implemented `rng() < RESET_PROBABILITY` (`RESET_PROBABILITY = 0.025`), which is the same ~2.5% chance as `> 0.975` would give under a real `Math.random()` (uniform on `[0,1)`), but satisfies the literal directional test cases in `<behavior>`.
- **Files modified:** `src/components/terminal/matrixRain.ts`, `src/components/terminal/matrixRain.test.ts`
- **Verification:** All 9 tests in `matrixRain.test.ts` pass; `npx tsc --noEmit` clean.
- **Committed in:** `21a7f92` (Task 1 GREEN commit)

---

**Total deviations:** 1 auto-fixed (1 bug — internal plan contradiction)
**Impact on plan:** No scope creep; the fix only changes the comparison operator/threshold value, not the overall algorithm or its intended rarity.

## Issues Encountered

- **Worktree environment was stale/incomplete at spawn time.** `git rev-parse --abbrev-ref HEAD` confirmed the branch was correctly `worktree-agent-a33cfd4221d4ae424`, but `git merge-base HEAD <expected-base>` did not match the orchestrator's expected base commit — the worktree's `<worktree_branch_check>` reset step had not yet run (the compound bash command it was originally written as was rejected by this session's sandboxing, which requires simple, single-purpose commands). Ran `git reset --hard 6c6749c...` manually to correct the base, per the setup instructions.
- **`.planning/` is a gitignored-but-partially-tracked directory** (per project convention: PROJECT.md, codebase/, and some past SUMMARY.md files are tracked; Phase 6's planning artifacts — CONTEXT.md, RESEARCH.md, UI-SPEC.md, all `06-*-PLAN.md` files — were never committed to git at all, since they're local-only planning output). This worktree's filesystem copy of `.planning/` therefore never had Phase 6's plan files, `STATE.md`, `ROADMAP.md`, `REQUIREMENTS.md`, or `config.json` — they simply don't exist anywhere in git history. Resolved by copying these files directly (plain `cp`, not a git operation) from the main repo checkout (`/home/tona/dev/tonatiuham-dot-dev/.planning/`) into this worktree's `.planning/` directory, so the plan and its context could be read.
- **No `node_modules` in the worktree.** Worktrees created via `git worktree add` do not carry over `node_modules` (correctly gitignored). Rather than running a slow `npm install` for zero dependency changes, symlinked `node_modules` from the main repo checkout (`ln -s /home/tona/dev/tonatiuham-dot-dev/node_modules node_modules`) so `vitest`/`tsc` could run. This symlink is untracked by git (appears as `?? node_modules` in `git status`) and was never staged/committed.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

**BLOCKED on Task 3's human-verify checkpoint.** All code for Task 3 (PanelShell.tsx wiring + theme.css flex-fill fix) is written, committed, and passes `npx tsc --noEmit` + the full `npm test` suite (294/294 passing across 43 files) — but the actual visual/leak verification described in the plan (real browser, `npm run dev`, confirm animation renders/fills the panel, confirm Tokyo Night green dominance, confirm no orphaned rAF loop after close, confirm clean cmatrix→tetris replacement) has NOT been performed. This requires a real browser session and cannot be automated from this environment.

**Once approved:** PANEL-01 is fully satisfied and Plan 06-05 (tetris panel content) can safely reuse the exact same `PanelShell.tsx` insertion point pattern established here.

---
*Phase: 06-panels-easter-eggs*
*Completed: 2026-07-29 (Tasks 1-2 fully done; Task 3 code committed, checkpoint pending)*

## Self-Check: PASSED

All created/modified files verified present on disk:
- `src/components/terminal/matrixRain.ts` — FOUND
- `src/components/terminal/matrixRain.test.ts` — FOUND
- `src/components/terminal/CmatrixCanvas.tsx` — FOUND
- `src/components/terminal/PanelShell.tsx` — FOUND
- `src/styles/theme.css` — FOUND
- `.planning/phases/06-panels-easter-eggs/06-03-SUMMARY.md` — FOUND

All claimed commit hashes verified present in `git log`:
- `752ae98`, `21a7f92`, `1bd9c28`, `aa0c57b`, `699ea3c` — all FOUND
