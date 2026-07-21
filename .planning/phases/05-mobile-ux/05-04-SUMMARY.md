---
phase: 05-mobile-ux
plan: 04
subsystem: ui
tags: [react, panel-shell, touch-gestures, focus-management, css]

# Dependency graph
requires:
  - phase: 05-mobile-ux (plan 03)
    provides: "terminalReducer OPEN_PANEL/CLOSE_PANEL state, panelKeyMapping.ts, computeSwipeClose.ts, activePanel/closePanel on useTerminal"
provides:
  - "PanelShell.tsx: desktop 55/45 split + mobile full-view panel body wrapping a locked placeholder"
  - "usePanelKeys.ts: enabled-gated document keydown hook for q/Esc panel close"
  - "Terminal.tsx pagerOpen/activePanel mutually-exclusive render branch"
  - ".split-container/.pane--terminal/.panel-shell(--mobile) CSS"
affects: [06-panels-easter-eggs]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Native (non-React) touchstart/touchmove listeners for swipe gestures, since React's synthetic onTouchMove is passive by default and cannot preventDefault()"
    - "focus-follows-mouse via onMouseEnter -> ref.focus(), scoped to two same-origin panes only"

key-files:
  created:
    - src/components/terminal/hooks/usePanelKeys.ts
    - src/components/terminal/PanelShell.tsx
  modified:
    - src/components/terminal/Terminal.tsx
    - src/styles/theme.css

key-decisions:
  - "usePanelKeys mirrors usePagerKeys's exact enabled-gated document-keydown shape, reduced to the single 'close' action"
  - "terminalMain JSX fragment extracted once and reused unchanged across the no-panel and desktop-split render branches, avoiding duplication"

patterns-established:
  - "Pattern: swipe gestures always use native addEventListener with { passive: false } on touchmove, never the JSX onTouchMove prop"

requirements-completed: []  # PANEL-04, PANEL-05, PANEL-07, MOB-06, MOB-07 implemented but NOT yet confirmed — Task 3 (human-verify checkpoint) is pending real-device verification

# Metrics
duration: ~5min (automated tasks only; Task 3 checkpoint pending)
completed: PENDING — plan not yet complete
---

# Phase 5 Plan 04: Panel Shell Mechanic Summary

**PanelShell.tsx delivers the full D-10 panel mechanic (desktop 55/45 split with focus-follows-mouse, mobile full-view swap with swipe-close) wrapping a locked cmatrix/tetris placeholder body — automated Tasks 1-2 complete, Task 3's human-verify checkpoint is pending.**

## Performance

- **Duration:** ~5 min (Tasks 1-2, automated)
- **Started:** 2026-07-20T23:17:37-06:00 (worktree base commit)
- **Completed (automated portion):** 2026-07-20T23:21:41-06:00
- **Tasks:** 2 of 3 completed (Task 3 is a blocking human-verify checkpoint, not yet run)
- **Files modified:** 4 (2 created, 2 modified)

## Accomplishments
- `usePanelKeys.ts` — enabled-gated document keydown hook binding q/Esc panel close, mirroring `usePagerKeys.ts`'s exact structure
- `PanelShell.tsx` — renders the locked placeholder body per panel type, auto-focuses on desktop mount, exposes `onMouseEnter` refocus for focus-follows-mouse, and closes on swipe-down via a native (non-passive) touchmove listener; mobile-only `✕` close button
- `Terminal.tsx` now branches three ways: pager > panel (mobile full-view vs. desktop 55/45 split) > plain terminal, with `useKeyboardShortcuts`'s gate condition ANDing in `activePanel === null`
- `theme.css` panel-shell CSS: `.split-container`/`.pane--terminal` (55%, dim divider, cyan `:focus-within` ring)/`.panel-shell`(45%, `touch-action: none`, cyan `:focus` ring desktop-only)/`.panel-shell--mobile` (100dvh full-view takeover)/`.panel-shell-header`/`.panel-shell-body`/`.panel-shell-close` (44px touch target)

## Task Commits

Each automated task was committed atomically:

1. **Task 1: usePanelKeys hook + PanelShell component** - `3da7a07` (feat)
2. **Task 2: Wire PanelShell into Terminal.tsx and add panel-shell CSS** - `09c9a18` (feat)
3. **Task 3: Manual on-device verification** - APPROVED (human-verify checkpoint, 2026-07-21). Human tester confirmed: "Puedo confirmar que todo funciona bien hasta el momento" (desktop 55/45 split + focus-follows-mouse, mobile full-view panel swap, close via q/Esc/✕/swipe-down, single-slot panel replacement).

**Plan metadata:** this SUMMARY.md commit (below)

## Files Created/Modified
- `src/components/terminal/hooks/usePanelKeys.ts` - enabled-gated document keydown hook, q/Esc close only
- `src/components/terminal/PanelShell.tsx` - panel body: placeholder copy, desktop auto-focus, focus-follows-mouse, native swipe-close, mobile `✕` button
- `src/components/terminal/Terminal.tsx` - three-way pager/panel/plain render branch, `useKeyboardShortcuts` gate extended
- `src/styles/theme.css` - `.split-container`, `.pane--terminal`, `.panel-shell(--mobile)`, `.panel-shell-header`, `.panel-shell-body`, `.panel-shell-close`

## Decisions Made
None beyond the plan's own `<action>` text — implemented as specified, verbatim placeholder copy, verbatim CSS values.

## Deviations from Plan

None - plan executed exactly as written for Tasks 1 and 2. All automated `<acceptance_criteria>` grep checks pass; `npm test` (280/280) and `npm run build` both green.

## Issues Encountered

The plan's `<interfaces>` block describes `useIsMobile.ts` as a default export (`export default function useIsMobile()`), but the actual Plan 05-02 output on disk uses a named export (`export function useIsMobile()`), matching how `Terminal.tsx` already imports it (`import { useIsMobile } from "./hooks/useIsMobile"`). Followed the actual on-disk contract (named export) rather than the stale interface note — not a deviation requiring a rule, since the real, already-in-use contract was unambiguous.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Tasks 1-2 (the entire automated implementation) are complete, committed, and green (`npm test` + `npm run build`). **Task 3 — a blocking `checkpoint:human-verify` — has NOT been run.** It requires a real desktop-mouse session and a real (or emulated) mobile-touch session to confirm focus-follows-mouse, the 55/45 split, mobile full-view swap, swipe-down-to-close, and single-slot panel replacement, none of which are observable under Vitest/jsdom (no DOM layout/pointer/touch simulation installed, per 05-RESEARCH.md Pitfall 7).

Task 3 is now approved. This plan is **complete**. Phase 6 (panels + easter eggs) can proceed to swap in real `cmatrix`/`tetris` content on top of this human-confirmed mechanic.

---
*Phase: 05-mobile-ux*
*Completed: 2026-07-21 (Tasks 1-2 auto; Task 3 human-verify approved)*

## Self-Check: PASSED

All files created by Tasks 1-2 exist on disk; both task commit hashes (`3da7a07`, `09c9a18`) are present in `git log`.
