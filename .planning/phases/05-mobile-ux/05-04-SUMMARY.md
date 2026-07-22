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

---

## Post-checkpoint deviation: desktop floating-window visual polish (2026-07-22)

After Task 3's approval, the human product owner reviewed a live screenshot of the desktop split-view (terminal + `cmatrix`/`tetris` panel side by side) and requested a visual polish pass, explicitly citing Hyprland (a tiling window manager) as the inspiration: the split-view read as two flat, edge-to-edge, square-cornered panes with no breathing room, and the request was to make it look like floating desktop windows instead.

This is a real, explicit, user-approved deviation from `05-UI-SPEC.md`'s originally locked decisions for the desktop split-view — the 55/45 split with a plain 1px `--color-dim` divider border, and an *inset* `box-shadow` focus ring on the focused pane. Same category of override as the mobile font-size decision documented in `05-02-SUMMARY.md`'s UAT rounds (a locked spec value overridden by direct, explicit user instruction after seeing the real rendered result). No architectural change, no new dependency — CSS-only, desktop-scoped (`@media (min-width: 769px)`, the exact inverse of the existing mobile `@media (max-width: 768px)` block), zero mobile impact.

**What changed (`src/styles/theme.css`):**
- **`:root`** — new `--focus-glow: 0 0 0 2px var(--color-cyan), 0 0 16px 2px rgba(125, 207, 255, 0.45);` custom property, centralizing the glow value for its three consumers.
- **`body`** — desktop-only `padding: 16px 16px calc(16px + env(safe-area-inset-bottom)) 16px;`, layered on top of (not replacing) the existing unconditional `padding-bottom: env(safe-area-inset-bottom);` — gives the floating terminal window breathing room against the body's radial-gradient background.
- **`.terminal`** — desktop-only `height: calc(100dvh - 32px);` (fits exactly inside the new 16px top + 16px bottom body padding, no page-level scroll introduced), `background: var(--color-bg);` (was transparent/inherited — now reads as a solid floating surface), `border-radius: 12px;`.
- **`.pane--terminal`** — 1px `border-right: 1px solid var(--color-dim);` divider removed unconditionally (not just inside the media query — the divider concept is fully replaced, and this selector only ever renders in desktop split mode anyway per `Terminal.tsx`'s `isMobile` branch). Desktop-only `border-radius: 12px;` and `background: var(--color-bg);` added.
- **`.panel-shell:not(.panel-shell--mobile)`** — desktop-only `border-radius: 12px;`. `.panel-shell--mobile` intentionally gets no radius, staying full-bleed square per MOB-06.
- **`.split-container`** — desktop-only `gap: 12px;`, replacing the removed divider border as the visual separation between the two panes.
- **Focus ring** — the old unconditional `box-shadow: inset 0 0 0 2px var(--color-cyan);` on both `.pane--terminal:focus-within` and `.panel-shell:not(.panel-shell--mobile):focus` was removed from its original unconditional location and reintroduced desktop-only as `box-shadow: var(--focus-glow);` (an outer glow, not inset — inset reads as a flat highlight, an outer glow with a soft blur reads as a Hyprland-style active-window border).
- **New solo-glow rule** — `.terminal:focus-within:not(:has(.split-container)):not(:has(.pager)) { box-shadow: var(--focus-glow); }`, desktop-only. Needed because `TerminalOutput`/`TerminalPrompt`/`ChipBar` (solo mode), `.pane--terminal`/`.panel-shell` (split mode), and `.pager` (pager mode) are all descendants of `.terminal` — a plain `.terminal:focus-within` rule would fire simultaneously with the split/panel glow, producing two nested glowing borders at once. The `:has()` exclusion (supported in current Chrome/Safari/Firefox; not a concern for this personal-site project) makes exactly one glow visible at a time: solo `.terminal` glows only when there's no split/pager present; during a split, only whichever of `.pane--terminal`/`.panel-shell` currently has focus glows, never `.terminal` itself; during the pager, `.terminal` never glows (excluded via `:has(.pager)`) and the pager has no glow rule of its own (it's a single full-screen overlay with no focus-switching concept).

**Verification:** `npm test` — 284/284 passing, no regressions, no test file needed updates (CSS-only change). `npm run build` — succeeds, no new TypeScript/Astro errors.

**Note:** This is a visual-only change with no automated visual regression coverage (no jsdom/`@testing-library` layout simulation installed, per `05-RESEARCH.md` Pitfall 7 — same limitation noted for every other CSS-only change in this phase). As with every prior visual deviation in Phase 5, this needs a human screenshot/live check before being considered fully verified — it has not been visually confirmed by the executor.

**Commits:** `7c4f476` (feat, CSS change), plus this SUMMARY update (docs).
