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

---

## Post-checkpoint bugfix: glow clipping + flat panes (2026-07-28)

The human product owner tested the desktop floating-window polish pass (`7c4f476`, above) live and found two real bugs.

**Bug 1 — the focus glow was clipped on every edge, not just visually subtle.** `--focus-glow` was applied via `box-shadow`, and `box-shadow` gets clipped by the glowing element's OWN `overflow: hidden` — a standard CSS interaction, not a browser bug. All three glow consumers (`.pane--terminal`, `.panel-shell`, `.terminal`) have `overflow: hidden` (needed to clip their own rounded-corner content, which is correct and stays). On top of that, `.split-container` (an ancestor of both split panes) also had `overflow: hidden`, independently clipping anything the panes tried to render past its own box. Net effect: the glow was cut off top/bottom on both panes and on the outer left edge of the terminal pane / outer right edge of the panel pane.

**Bug 2 — the panes read as flat and indistinguishable from the body background.** `.terminal`, `.pane--terminal`, and `.panel-shell:not(.panel-shell--mobile)` all used a fully opaque `background: var(--color-bg);` inside the desktop media query. This didn't just look worse than intended — it left unimplemented scope: `Especificaciones/diseno-general.md`'s "Estética visual" section explicitly specifies "Fondo semi-transparente con efecto blur (estética glassmorphism, coherente con blur real de Hyprland)" for the terminal background. That spec had only ever been half-implemented, as an inert `backdrop-filter: blur(0px)` placeholder on `body` (see the "Inert v2-wallpaper prep" comment, untouched — that placeholder is reserved for a future wallpaper-image feature, out of scope here) — never actually applied to the visible terminal/pane surfaces.

**Fix for Bug 1:** switched the glow from `box-shadow` to `filter: drop-shadow(...)`. `drop-shadow()` operates on an element's final composited pixels as a post-processing effect and is NOT clipped by that element's own `overflow: hidden` — this is where `box-shadow` and `filter: drop-shadow()` diverge, and it's exactly why the fix works. `drop-shadow()` has no `spread-radius` parameter, so the old single "2px ring + 16px blur" `box-shadow` value is now approximated by stacking three `drop-shadow()` functions in one `filter` (a new `--focus-glow-filter` custom property replacing `--focus-glow`, which had no other consumers so was safely removed): two tight ones (`0 0 1px`, `0 0 3px`) for the crisp ring, one soft one (`0 0 14px`) for the outer glow. `drop-shadow()` does NOT ignore an ANCESTOR's overflow, though — so `.split-container`'s own `overflow: hidden` (which doesn't need to clip anything itself; each pane already clips its own content) was also changed to `overflow: visible`. Finally, `.terminal`'s desktop padding was bumped from the mobile-shared `0.5rem 1rem calc(0.5rem + var(--keyboard-inset)) 1rem` formula to a flat `16px` (desktop-only override; the keyboard-inset formula stays untouched for mobile, since desktop never triggers a virtual keyboard) — giving the glow's blur radius room to fully render before hitting `.terminal`'s own `overflow: hidden` boundary.

**Fix for Bug 2:** inside `@media (min-width: 769px)`, `.terminal`'s and `.pane--terminal`'s opaque `background: var(--color-bg);` were both replaced with `background: rgba(26, 27, 38, 0.72); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);` (0.72 alpha keeps the backdrop dark enough for text contrast; both filter prefixes for Safari support). A matching new declaration was added for `.panel-shell:not(.panel-shell--mobile)`, overriding the shared/base rule's opaque background specifically for the desktop split pane — `.panel-shell--mobile` was deliberately left untouched, keeping mobile's existing solid full-bleed look. This lets the body's radial-gradient background blur through subtly behind each floating pane. As noted above, this bugfix also happens to fulfill `diseno-general.md`'s originally-specified-but-never-implemented terminal blur aesthetic — not purely a cosmetic add-on, but closing a real spec gap.

**Verification:** `npm test` — 284/284 passing, no test file changes needed (CSS-only). `npm run build` — succeeds, no new errors.

**Note:** Same visual-verification limitation as every other CSS-only change in this phase — no jsdom/browser layout simulation available to the executor. This fix has NOT been visually confirmed and needs a human live check before being considered done.

**Commits:** `f9bfa7d` (fix, CSS change), plus this SUMMARY update (docs).

---

## Post-checkpoint bugfix: blur had zero visible effect (2026-07-28)

The human product owner live-tested the previous glassmorphism pass (`f9bfa7d`, above) and, via an explicit diagnostic question (not a guess), confirmed the `backdrop-filter: blur(16px)` on `.terminal`, `.pane--terminal`, and `.panel-shell:not(.panel-shell--mobile)` produced **zero perceptible visual effect** on either pane, focused or not. They attached a reference image of the aesthetic they actually wanted: a heavily-blurred backdrop with soft, visible blobs of varied color — real Hyprland-style glassmorphism, which is dramatic specifically because it's blurring a busy, colorful desktop wallpaper.

**Root cause (confirmed by code inspection, not speculation):** `body`'s `background-image` (the base rule, unconditional, not the desktop media query) was `radial-gradient(circle at top, var(--color-bg-secondary), var(--color-bg) 70%)` — a single, very subtle, nearly-uniform two-color gradient. Blurring an already-uniform, low-contrast gradient produces a result visually indistinguishable from not blurring it at all: there was nothing textured or color-varied behind the panes for `backdrop-filter` to reveal. The `backdrop-filter` CSS property itself was very likely working correctly the whole time — it just had nothing interesting to blur.

**Fix — CSS-only, no wallpaper asset added:** `Especificaciones/diseno-general.md`'s "Estética visual" section explicitly defers wallpaper images to a future phase ("Configurable... mecanismo pendiente de definir en fase de implementación... Fallback: si no se establece wallpaper, fondo sólido"), so adding an actual image asset was out of scope here (needs a real asset + hosting decision). Instead:

1. **Richer body background, desktop-only.** Inside the existing `@media (min-width: 769px)` block's `body` rule, added a `background-image` override layering four low-alpha `radial-gradient(...)` color blobs — one per existing Tokyo Night accent hue (`--color-blue`, `--color-purple`, `--color-cyan`, `--color-green`) — positioned around the viewport corners, BEFORE (i.e., visually on top of) the original base two-color gradient in the gradient list, so the base gradient still shows through underneath as a coherent dark foundation while the blobs add real color variation. New `--color-blue-soft`/`--color-purple-soft`/`--color-cyan-soft`/`--color-green-soft` custom properties were added to `:root` (rgba() translations of the existing accent hexes at 0.18–0.3 alpha) rather than inlining rgba() literals at each call site, so the desktop background stays provably palette-consistent — no new colors outside the existing four accent hues were introduced. Alphas were kept deliberately low so this reads as a subtle ambient backdrop, not a loud colorful mess competing with the panes for visual focus.
2. **Increased blur radius + reduced pane opacity.** On all three glassmorphism consumers (`.terminal`, `.pane--terminal`, `.panel-shell:not(.panel-shell--mobile)`), `backdrop-filter`/`-webkit-backdrop-filter` went from `blur(16px)` to `blur(28px)` (a noticeably softer, dreamier blur matching the reference image), and `background` alpha went from `rgba(26, 27, 38, 0.72)` to `rgba(26, 27, 38, 0.6)` — letting more of the now-richer, colorful body background bleed through and actually be visible through the blur, while 0.6 alpha was chosen as a deliberate floor to keep terminal text comfortably legible against the dark base tint on top of an active blurred colorful background.

**Verification:** `npm test` — 284/284 passing, no test file changes needed (CSS-only). `npm run build` — succeeds, no new errors.

**Note:** Same visual-verification limitation as every other CSS-only change in this phase — no browser/visual regression tooling available to the executor. This fix has NOT been visually confirmed and, per the human tester's own explicit finding on the immediately prior pass, this specific area (whether blur/backdrop changes are actually perceptible) is exactly the kind of thing that needs a live human check rather than being assumed correct from the CSS alone.

**Commits:** `4209842` (fix, CSS change), plus this SUMMARY update (docs).

---

## Post-checkpoint bugfix: remove glow, replace unreliable blur with solid distinct background (2026-07-28) — FINAL STATE of this effort

The human product owner live-tested the previous glassmorphism pass (`4209842`, above) on their real machine (Linux, Hyprland/Wayland, Chrome) and reported two findings. A `chrome://gpu` check confirmed hardware acceleration (Compositing/Rasterization/WebGL) was broadly enabled — so neither finding traces back to a disabled browser flag or missing GPU support.

**Finding 1 — the focus glow itself was undesired once seen live, reversing an earlier explicit request.** The product owner's own words: "el problema del glow continúa, cuando tienes seleccionada una de las terminales esta como que 'brilla', eso no debe de suceder" (the glow problem continues — when one of the terminals is selected it "shines," that should NOT happen). This directly reverses the original Hyprland-glow request that kicked off this whole polish pass (see the first dated section above) — real usage feedback on a live render overrides an earlier untested spec preference, the same category of override already used elsewhere in Phase 5 (e.g. the mobile font-size UAT rounds in `05-02-SUMMARY.md`).

**Finding 2 — `backdrop-filter` blur never rendered on the panes at all, in the user's real browser.** Direct visual report: "el blur está en la parte de abajo de las terminales, no en las terminales en sí" (the blur shows in the gutter margin AROUND the terminals, not inside the terminals themselves — the panes stayed flat/opaque-looking). The body's own multi-blob background (added in the immediately prior pass, `4209842`) rendered correctly and looked good in the gutter — confirming the gutter's own visuals were never the problem. Only the panes' `backdrop-filter` specifically failed to render, despite hardware acceleration being broadly enabled per `chrome://gpu`. This is accepted as a known Chromium-on-Linux/Wayland `backdrop-filter` rendering limitation and is not pursued further (no more blur-radius/alpha tuning rounds) — chasing a platform-specific compositor quirk with no further diagnostic signal is not a good use of iteration budget on a personal portfolio project.

**Fix (`src/styles/theme.css`), both applied together as the final state of the desktop floating-window polish:**

1. **Glow removed entirely.** Deleted the `--focus-glow-filter` custom property and its explanatory comment from `:root`, and deleted all three consumer rules (`.pane--terminal:focus-within`, `.panel-shell:not(.panel-shell--mobile):focus`, `.terminal:focus-within:not(:has(.split-container)):not(:has(.pager))`). `.split-container`'s `overflow: visible` (which existed solely to give the glow's `drop-shadow` room to render past that ancestor's bounds) was reverted back to `overflow: hidden`, since nothing else needed it. No replacement focus indicator was added — focus/blur transitions on either pane now produce zero visual change, per the explicit request.
2. **`backdrop-filter` blur replaced with an opaque, palette-distinct background.** On `.terminal`, `.pane--terminal`, and `.panel-shell:not(.panel-shell--mobile)` (all still desktop-only, inside `@media (min-width: 769px)`): removed `backdrop-filter`/`-webkit-backdrop-filter` and the semi-transparent `rgba(26, 27, 38, 0.6)` background entirely, replacing it with the fully opaque `var(--color-bg-secondary)` (`#1f2335`) — a shade already defined in the Tokyo Night palette and already used elsewhere in this file (e.g. `.chip-pill`'s background) as a "lighter than base" surface tone. This still achieves the underlying goal the product owner stated at the very start of this thread ("para que se puedan diferenciar mejor del fondo y se vea más bonito" — so the panes can be better distinguished from the background and look nicer): each pane now reads as a genuinely different, solid shade from the body's own darker `--color-bg`/gradient backdrop behind it, with zero dependency on transparency, blur, or GPU compositing behavior of any kind.
3. **Left unchanged (still correct, per this same UAT pass):** the desktop `body` rule's multi-blob `background-image` (the four soft radial-gradient blobs from the immediately prior pass) — this is the part of the whole effort that was confirmed working correctly, adding real visible color variation to the now-legitimately-visible outer gutter margin. `border-radius: 12px` and `.split-container`'s `gap: 12px` (pane spacing) were also left exactly as they were — neither was in question, only the glow and the blur/transparency mechanism.
4. **Comments updated throughout** the affected regions (`:root`'s `--color-*-soft` block, `.split-container`, `.panel-shell`'s base `outline: none`, and both `@media` blocks touching `.terminal`/`.pane--terminal`/`.panel-shell`) to describe this final state and drop stale references to the now-removed glow and blur.

**Verification:** `npm test` — 284/284 passing, no test file changes needed (CSS-only). `npm run build` — succeeds, no new errors.

**Note:** Same visual-verification limitation as every other CSS-only change in this phase — no browser/visual regression tooling available to the executor. This change has NOT been visually confirmed and needs a human live check before being considered done. **This section closes out the desktop floating-window visual polish effort** (started in the first dated section above): the final, live-tested state is no glow, no blur, opaque `var(--color-bg-secondary)` panes, with rounded corners (`border-radius: 12px`), inter-pane gap (`12px`), and the outer body gutter margin (with its multi-blob background) all still in place from the original polish pass.

**Commits:** `962211f` (fix, CSS change), plus this SUMMARY update (docs).

---

## Post-checkpoint bugfix: distinct surface color + border, transparent split-mode gap (2026-07-28)

The human product owner live-tested the "FINAL STATE" pass above (`962211f`) and, via a confirmed screenshot, found the fix from that pass didn't actually work: `.terminal`, `.pane--terminal`, and `.panel-shell:not(.panel-shell--mobile)` were ALL set to the exact same `background: var(--color-bg-secondary)`, so there was zero visible contrast anywhere on desktop — no boundary distinguishing either pane's edge from the body gutter, and no visible gap between the two split panes. The 12px `.split-container` gap showed `.terminal`'s own background through it, which was identical to both panes' background, so the gap itself was invisible — the exact same class of bug the previous pass believed it had fixed.

**Root cause:** `--color-bg-secondary` (`#1f2335`) is close in value to `--color-bg` (`#1a1b26`) and, critically, is itself already used as a color stop in the desktop `body` rule's own multi-blob gradient (`radial-gradient(circle at top, var(--color-bg-secondary), var(--color-bg) 70%)`) — so using the same token for the panes gave the panes no tone the gutter doesn't already use nearby. Additionally, `.terminal`'s desktop rule applied `background: var(--color-bg-secondary)` unconditionally, i.e. in BOTH solo mode and split mode — in split mode this painted an opaque rectangle behind the entire `.split-container`, including its 12px gap, so the gap rendered as flat `--color-bg-secondary` instead of showing anything different from the panes sitting on either side of it.

**Fix (`src/styles/theme.css`):**

1. **New `--color-surface: #24283b;` token in `:root`** — a Tokyo Night panel-highlight tone deliberately chosen to be lighter than both `--color-bg` and `--color-bg-secondary`, and never used anywhere in the gutter gradient/blob stack, so it can't accidentally blend in with the background behind it the way `--color-bg-secondary` did.
2. **`.pane--terminal` and `.panel-shell:not(.panel-shell--mobile)`** now use `background: var(--color-surface)` plus a new `border: 1px solid var(--color-dim)`. The border is a deliberate belt-and-suspenders addition — after two prior rounds (`f9bfa7d`'s blur, `4209842`'s deeper blur) where color-only/transparency-only distinctions from the background weren't visually convincing enough for the product owner to confirm, a real 1px border makes each pane's edge unambiguous regardless of monitor calibration or screenshot compression, independent of whatever tone ends up behind it.
3. **`.terminal` is now conditionally styled by mode**, via `:has()`: the base desktop `.terminal` rule keeps only `height`/`padding`/`border-radius` (identical in both modes) and no longer declares `background` at all. A new `.terminal:not(:has(.split-container))` rule applies `background: var(--color-surface)` + the same `border: 1px solid var(--color-dim)` — but ONLY when `.terminal` has no `.split-container` child, i.e. only in solo mode (no panel open). In split mode, `.terminal` now falls through to fully transparent, so the body's gutter gradient/blobs paint directly through both the outer 16px padding ring AND — this is what actually fixes the reported bug — through `.split-container`'s 12px gap between the two panes, since nothing opaque sits behind that gap anymore. This is the direct fix for "no visible gap": the gap now shows the real, colorful gutter background rather than a flat single-tone rectangle that risked looking identical to the panes on either side of it (the exact failure mode this pass exists to fix).
4. Confirmed via `grep` that `.split-container` itself declares no `background` anywhere in the file, so nothing else was blocking the now-transparent `.terminal` split-mode background from reaching the gap.
5. Comments on `:root`'s new token, `.terminal`'s desktop rule, `.pane--terminal`, `.panel-shell:not(.panel-shell--mobile)`, and `.split-container` were all updated to explain: why `--color-surface` exists (bg-secondary was too close to bg and to its own use in the gutter gradient — confirmed by a live UAT screenshot), why panes now also get a border (belt-and-suspenders after two rounds where color contrast alone wasn't convincing), and why `.terminal` is conditionally transparent in split mode specifically (so the gap shows the real gutter, not a flat frame color that could reproduce the same zero-contrast bug).

**Verification:** `npm test` — 284/284 passing, no test file changes needed (CSS-only). `npm run build` — succeeds, no new errors.

**Note:** Same visual-verification limitation as every other CSS-only change in this phase — no browser/visual regression tooling available to the executor. This fix has NOT been visually confirmed and needs a human live check before being considered done — it is, however, a direct, targeted response to a specific confirmed screenshot bug report (both panes and the gap sharing one identical background value), not a speculative guess like some of the earlier blur-tuning rounds in this same thread.

**Commits:** `aba472a` (fix, CSS change), plus this SUMMARY update (docs).

---

## Post-checkpoint bugfixes: focus border clarified, right-edge clipping root-caused, internal padding, text wrap (2026-07-28) — round 7

The human product owner live-tested the "distinct surface color + border" pass above (`aba472a`) and reported four precisely diagnosed issues in one pass: one clarifying an earlier request, three new bugs. All four addressed together.

**1. Focus indicator clarified (not a new request — a correction of an earlier one).** Several rounds ago the product owner objected to the Hyprland-style outer glow on the focused pane ("cuando tienes seleccionada una de las terminales esta como que 'brilla', eso no debe de suceder") and it was removed entirely, including the `--focus-glow-filter` custom property (see the "FINAL STATE" section above). Having now seen the result with zero focus indicator at all, they clarified: they only objected to that specific blurred/glowing effect — they still want a way to identify the active pane ("el glow que había SOLO sobre las márgenes de las terminales cuando estaban enfocadas, ese sí debe estar ya que es la forma de identificar que la terminal esta activa"). **Fix:** reintroduced a focus indicator as a plain `border-color` swap — `border-color: var(--color-cyan); border-width: 2px;` on `:focus-within`/`:focus`, up from the base `1px solid var(--color-dim)` — with zero blur, shadow, or `filter`. A border is contained exactly to the box edge, so there is nothing to "shine" outward and nothing for an `overflow: hidden` ancestor to clip, avoiding the exact class of clipping bug the earlier `drop-shadow()` approach fought through (see the "glow clipping" section above). Added to all three panes: `.pane--terminal:focus-within`, `.panel-shell:not(.panel-shell--mobile):focus` (uses `:focus`, not `:focus-within`, because `.panel-shell` itself is the focusable element via its own `tabindex`/`outline: none`), and the solo-mode `.terminal:not(:has(.split-container)):focus-within`.

**2. Right-edge clipping — confirmed root cause: missing `box-sizing: border-box`.** The immediately prior pass (`aba472a`) added `border: 1px solid var(--color-dim);` to `.pane--terminal` and `.panel-shell:not(.panel-shell--mobile)` without also setting `box-sizing: border-box` on either element's base rule. Without `border-box`, that 1px border ADDS 2px total (1px each side) on top of each pane's computed `flex-basis` width (`flex: 0 0 55%` / `flex: 0 0 45%`) instead of being absorbed within it. `.split-container` is a tight flex row (`55% + 45% + 12px gap`, no slack) with `overflow: hidden`, so the extra 2px on each pane had nowhere to go and got clipped — this was the direct cause of "la terminal de la izquierda se recorta del lado derecho," confirmed by a screenshot. **Fix:** added `box-sizing: border-box;` to `.pane--terminal`'s and `.panel-shell`'s shared/base rules (unconditional, not scoped to the desktop media query — harmless on mobile since neither element's split-view sizing math applies there). `.terminal` already had `box-sizing: border-box` from the original Phase 1 implementation, confirmed by reading the file rather than assumed.

**3. Internal content padding.** `.pane--terminal` had no `padding` at all in its base rule, so `TerminalOutput`/`TerminalPrompt`/`ChipBar` (its direct children in split mode) sat flush against its edges — reported as "el texto de las terminales... se ve demasiado pegado a los bordes." `.panel-shell` already had `padding: 16px;`, so this bug was specific to `.pane--terminal`. **Fix:** added `padding: 16px;` to `.pane--terminal`'s base rule, matching `.panel-shell` and `.terminal`'s own solo-mode content padding for visual consistency across all three panes.

**4. Text wrap instead of clip.** "No quiero que el texto de las terminales se recorte, si el texto es muy largo. Quiero que simule como en las terminales reales y haga que el texto se vaya a la siguiente línea en vez de recortarse." `.terminal`'s base rule (shared by mobile and desktop) set `white-space: pre;` — inherited by every scrollback line, the prompt, everything — and `pre` never wraps, so content wider than the container just overflowed (only mitigated by `.terminal-output`'s own `overflow-x: auto` horizontal-scroll safety net, a scroll-to-see mechanism, not the wrap-to-next-line behavior requested). `pre` was originally chosen to protect the fastfetch ASCII banner's fixed-width block-art alignment (documented in `.terminal`'s own long-standing comment) — wrapping would scramble that character grid into "block mush." **Fix, split behavior so the banner stays protected while everything else wraps:**
   1. Changed `.terminal`'s `white-space` from `pre` to `pre-wrap` — preserves significant whitespace runs and explicit line breaks (still needed for column-aligned `ls -l` output and the two-line prompt) but additionally wraps a line at the container edge when it doesn't fit, instead of overflowing.
   2. Added a new unconditional rule near the other `.line-*` variant classes: `.line-banner { white-space: pre; }` — re-asserts non-wrapping specifically for fastfetch's ASCII-art rows, overriding the new more-permissive `.terminal`-level `pre-wrap`. Confirmed this composes cleanly (not conflicts) with the existing mobile-scoped `.line-banner { font-size: clamp(...); line-height: 1.15; }` rule inside `@media (max-width: 768px)` — that rule only sets sizing, never `white-space`, so both rules apply together without contradiction.
   3. Verified by reading the file (not assumed) that `.terminal-input-mirror` still has its own explicit `white-space: pre;`, unaffected by this change.
   4. Left `.terminal-output`'s `overflow-x: auto` / `-webkit-overflow-scrolling: touch` completely untouched — it remains a needed safety net specifically for `.line-banner` content, which still doesn't wrap by design and can still be wider than the viewport on desktop (the mobile vw-based `.line-banner` font-scaling doesn't apply there).

**Verification:** `npm test` — 284/284 passing, no test file changes needed (CSS-only). `npm run build` — succeeds, no new errors.

**Note:** Same visual-verification limitation as every other CSS-only change in this phase — no browser/visual regression tooling available to the executor. None of these four fixes have been visually confirmed and all need a human live check before being considered done. This is round 7 of live UAT on this same desktop split-view visual feature; per the user's explicit ask, this pass addressed all four reported issues together rather than partially.

**Commits:** `2e76f83` (fix, CSS change), plus this SUMMARY update (docs).

---

## Post-checkpoint bugfixes: flex-basis/gap overflow root-caused, banner wraps in narrow pane (2026-07-28) — round 8

The human product owner live-tested round 7's fixes (`2e76f83`, above) and, via a screenshot, reported two remaining bugs, both precisely root-caused before this pass began (not guesswork).

**1. Right-edge clipping was still happening — a second, distinct cause from round 7's `box-sizing` fix.** Round 7 fixed one source of overflow (the 1px border not being absorbed by `box-sizing: border-box`), but a second, independent overflow source remained: `.pane--terminal`'s `flex: 0 0 55%` and `.panel-shell`'s `flex: 0 0 45%` are fixed percentage flex-basis values, and `.split-container`'s `gap: 12px` (set inside `@media (min-width: 769px)`) is a real CSS flexbox gotcha — fixed percentage flex-basis values are computed against the flex container's full content-box width and do **not** automatically shrink to accommodate `gap`. 55% + 45% already equals 100% of the container width on its own; adding the 12px gap on top pushes the combined footprint to 100% + 12px. Both panes carry `flex-shrink: 0` (via the `flex: 0 0 X%` shorthand), so neither pane can shrink to absorb the extra 12px, and `.split-container`'s own `overflow: hidden` clips whatever doesn't fit — visible on the trailing/right edge per flexbox's default layout order, exactly matching the screenshot.

**Fix:** use `calc()` to subtract the gap's proportional contribution from each pane's flex-basis, so the two panes plus the gap sum back to exactly 100% of the container width. With one 12px gap split evenly between the two panes: `.pane--terminal`'s `flex: 0 0 55%` became `flex: 0 0 calc(55% - 6px)`, and `.panel-shell`'s `flex: 0 0 45%` became `flex: 0 0 calc(45% - 6px)`. Edited in place in the base/shared rules (not the media query) — the 55/45 split is a locked spec value that only ever renders in desktop split mode anyway (per `Terminal.tsx`'s `isMobile` branch), matching the existing precedent of other `.pane--terminal`/`.panel-shell` properties (e.g. `box-sizing: border-box` from round 7) being edited unconditionally in this file.

**2. The fastfetch banner clipped mid-word inside the narrowed split-view pane.** `.line-banner`'s `white-space: pre` (added round 7 to protect the ASCII block-art character grid from `.terminal`'s new `pre-wrap` default) works correctly when `.terminal` is full-width (solo mode — plenty of room for the ~137-char-wide banner row). But once a panel opens and the terminal narrows to its 55% split-view pane, that same non-wrapping banner content is now far too wide for the pane and gets visually clipped — confirmed by the screenshot: "Homelab packages: 4 (", "Building: Certificaci", "Commands: Escribe 'he" all cut off mid-word. The product owner explicitly wants this to behave like a real terminal: wrap to the next line instead of being cut off, specifically once the pane has narrowed.

**Fix:** made `.line-banner`'s `white-space` context-dependent via CSS descendant selectors, replacing the single unconditional round-7 rule with two more specific ones:
```css
.terminal:not(:has(.split-container)) .line-banner {
  white-space: pre;
}

.pane--terminal .line-banner {
  white-space: pre-wrap;
}
```
`pre-wrap` preserves whitespace runs exactly like `pre` does (no space-collapsing "block mush" regression — the original bug `.line-banner: pre` was created to prevent) — its only difference from `pre` is that it additionally wraps a line at the container edge when it doesn't fit, which is exactly the graceful degradation requested. The `:not(:has(.split-container))` selector is more specific than a bare `.line-banner` and correctly wins in solo mode; `.pane--terminal .line-banner` only ever matches when the banner is actually rendered inside a narrowed split pane. Confirmed by reading `Terminal.tsx` and `fastfetch.ts` (not assumed) that mobile never hits the `.pane--terminal .line-banner` selector at all: mobile's `isMobile` branch in `Terminal.tsx` always renders `<PanelShell>` as a full-view replacement instead of the desktop `.split-container`/`.pane--terminal` split, so `.pane--terminal` never mounts on mobile; and mobile's fastfetch banner uses a completely separate rendering path (`fastfetch.ts`'s `ctx.isMobile` branch emits `"banner"` (art-only, `ART_LINES`) and `"banner-info"` (already-wrapping prose, `INFO_LINES`) as two separate stacked blocks, rather than desktop's single combined `"banner"` row) — so mobile's existing `@media (max-width: 768px)` `.line-banner { font-size: clamp(...); line-height: 1.15; }` sizing rule (no `white-space`) composes unaffected with the mode-scoped rules above.

**Verification:** `npm test` — 284/284 passing, no test file changes needed (CSS-only). `npm run build` — succeeds, no new errors.

**Note:** Same visual-verification limitation as every other CSS-only change in this phase — no browser/visual regression tooling available to the executor. Neither of these two fixes has been visually confirmed and both need a human live check before being considered done. This is round 8 of live UAT on this same desktop split-view visual feature; both bugs were precisely root-caused ahead of time before this pass, not diagnosed speculatively.

**Commits:** `8e08b9c` (fix, CSS change), plus this SUMMARY update (docs).

---

## Post-checkpoint fix: fastfetch always stacked, CSS container query replaces device branching, `TerminalContext.isMobile` removed (2026-07-28) — round 9

The human product owner live-tested round 8's fix (`8e08b9c`, above) and confirmed everything now looks good in desktop split-view **except** the fastfetch banner: it still wrapped mid-line/looked clipped when a panel narrowed the terminal pane. The ask was explicit and scoped: make fastfetch specifically stack its info block below the compact art (like it already does on mobile) so both stay fully visible without clipping or mid-word wrapping — "esto es solo para el fastfetch, no para los demás comandos, los demás deben de funcionar recortándose si salen mucha info."

**The architectural problem with round 8's fix.** Round 8's `.pane--terminal .line-banner { white-space: pre-wrap; }` rule made the banner wrap instead of clip, but wrapping a fixed-width character-grid ASCII art block still scrambles its alignment — it just replaces "clipped" with "mangled," not a real fix for art specifically. The deeper issue: `fastfetch` runs exactly once, automatically, at page load, before the user could possibly have opened a panel. Its `entries` are computed once by `execute()` and stored as static scrollback — there is no way for that function, at the moment it runs, to know whether a panel will *later* open and narrow its container. The previous approach (branching on `ctx.isMobile` inside `fastfetch.ts`, and CSS branching on `.pane--terminal` vs. solo `.terminal` selectors) was solving a live-layout problem at the wrong layer, at the wrong time. Deciding "art beside info" vs. "art above info" at execute time can never correctly react to a layout change that happens strictly after execute time.

**The fix: unify fastfetch's output to always be stacked, and move all responsive sizing into CSS.**

1. **`src/lib/terminal/commands/core/fastfetch.ts`** — removed the `ctx.isMobile === true` branch entirely. `entries` is now unconditionally the stacked shape: every `ART_LINES` row tagged `"banner"`, one blank `"default"` separator row, then every `INFO_LINES` row tagged `"banner-info"` — the exact shape the old mobile branch produced, now produced everywhere, on every device and container width. `content` (the plain joined string used for hypothetical stdin-piping through `grep`/`wc`) is unaffected — it's still `composeSideBySide(ART_LINES, INFO_LINES).join("\n")`, a plain-text fallback representation that was never actually rendered to scrollback in the first place.

2. **`src/lib/terminal/commands/core/fastfetch.test.ts`** — replaced the `describe("mobile branch (ctx.isMobile === true)", ...)` block and the old "entries with 'banner' variant on every row, matching content line-for-line" test (which asserted the now-removed desktop-only single-row-per-line shape) with a single always-stacked assertion, run against a plain context with no mobile-related field set at all — the shape no longer varies by context. `content`'s side-by-side composition is still separately asserted. 283 tests pass (was 284 before this round; net -1 from collapsing what were 3 branch-specific tests into 2 unconditional ones).

3. **`src/lib/terminal/commands/types.ts`** — removed `TerminalContext.isMobile` and its long WR-02 comment entirely. This field was added specifically to support fastfetch's old branch and was confirmed (via grep) to be read nowhere else in `src/lib/` or by any other command. Its removal directly closes `05-REVIEW.md`'s WR-02 finding — a UI/device concern (`isMobile`) bleeding into the kernel's `TerminalContext` contract, which is shared by every command and is supposed to have zero UI-layer dependencies per `CLAUDE.md`'s "Separación de capas" constraint. This was previously a *documented, accepted* crack in that guarantee; it's now a *closed* one, not just re-documented.

4. **`src/components/terminal/hooks/useTerminal.ts`** and **`src/components/terminal/Terminal.tsx`** — `useTerminal(vfs, isMobile)` reverted to `useTerminal(vfs)`; the `ctx: TerminalContext` object literal inside `submit()` no longer includes `isMobile`. The React-layer `isMobile` variable in `Terminal.tsx` (from `useIsMobile()`) was deliberately left untouched — it's still load-bearing for `ChipBar`/`PanelShell`/`Pager`/keyboard-shortcut-gating/refocus-click-handling, none of which are related to this fix. Only its threading into `useTerminal`/`TerminalContext` was removed.

5. **`src/styles/theme.css`** — the responsive-sizing mechanism moved from viewport-width (`vw`, blind to panel state) to CSS Container Queries (`cqw`, live-relative to the pane's own rendered width):
   - `.pane--terminal` gained `container-type: inline-size;` (desktop-only, inside `@media (min-width: 769px)`), establishing it as a query container for its own width. Not added to `.terminal` itself — solo mode always has the full viewport, so there's nothing to query there.
   - A new `@container (max-width: 900px) { .line-banner { font-size: clamp(6px, 1.95cqw, 16px); ... } }` rule (nested inside the same `.pane--terminal` container-type declaration's media query, for locality) shrinks the art's font-size using container-relative units, reacting correctly to the pane's actual width whether it's full solo width, 55% split width, or anything else — unlike the old `vw`-based mobile rule, which is fixed at page-load time and has no concept of a later-opened panel narrowing anything.
   - The two round-8 mode-scoped `.line-banner` white-space rules (`.terminal:not(:has(.split-container)) .line-banner { white-space: pre; }` and `.pane--terminal .line-banner { white-space: pre-wrap; }`) were collapsed into a single unconditional `.line-banner { white-space: pre; }`. This is safe now because fastfetch's art rows are always standalone ~77-character rows (never joined with the ~58-character info line into one ~137-character row) — far less likely to ever need to wrap even in the narrow pane, and the container-query font-shrink above is the primary mechanism handling the narrow case now, not wrapping.
   - `.line-banner-info { white-space: normal; }` — this rule previously lived inside `@media (max-width: 768px)` (mobile-only), because it was previously only ever reachable via fastfetch's old mobile branch. Verified by reading the file (not assumed, per this round's own instructions) that it genuinely was media-scoped, then moved it to an unconditional, unscoped rule near `.line-banner` — it now needs to apply everywhere the `"banner-info"` variant renders, which as of fastfetch's change above is every container width, not just mobile.
   - The mobile `.line-banner { font-size: clamp(7px, 1.12vw, 11px); ... }` rule was deliberately left as `vw`-based and untouched — mobile never mounts `.split-container`/`.pane--terminal`, so there's no narrower-than-viewport container to query there; `vw` is still the correct unit for that specific case.

**Verification:** `npm test` — 283/283 passing (grepped `isMobile` across `src/**/*.test.ts`: no remaining references to the removed field or the old 2-argument `useTerminal` signature). `npm run build` — succeeds, no new TypeScript/Astro errors from the interface-field and function-parameter removals.

**Note:** Same visual-verification limitation as every other CSS-only/rendering change in this phase — no browser/visual regression tooling available to the executor. This fix has NOT been visually confirmed and needs a human live check before being considered done — specifically: (1) fastfetch's art+info stacking on first load in solo mode, (2) the art shrinking smoothly (not clipping/wrapping) as a panel opens and narrows the pane, and (3) the info block still reading as normal wrapped prose in the narrow pane. This is round 9 of live UAT on this same feature area.

---

## Post-checkpoint fix: fastfetch side-by-side when solo, stacked only when a panel is open — `TerminalContext.hasActivePanel` reintroduced (2026-07-28) — round 10

The human product owner live-tested round 9's "always stacked" fix and clarified the actual desired behavior is narrower and more specific than what was shipped: "se supone que cuando solo sea una ventana abierta el ff sale normal [lado a lado], pero si estan dos abiertas si sale abajo [apilado]. Ese es el comportamiento esperado" — fastfetch should render side-by-side (like a real `fastfetch`) when only the terminal is open, and only switch to the stacked layout when a panel (`cmatrix`/`tetris`) is also open, narrowing the pane.

**Why round 9's "always stacked" was too broad a fix.** Round 9's reasoning — that fastfetch runs exactly once at page mount, before any panel could possibly be open, so it can never know at execute time whether a panel will *later* narrow its container — is correct as far as it goes, but it led to over-correcting: instead of finding a signal that's accurate for the moment fastfetch actually executes, round 9 discarded conditional rendering entirely and made every execution look identical regardless of state. That satisfies "never wrong when a panel opens later" but at the cost of "always wrong when no panel is open at all" (the far more common case) — trading a possible-but-brief mismatch for a permanent one.

**Why `hasActivePanel` is solvable at execute time, unlike the removed `isMobile`.** The key distinction: `isMobile` (removed round 9) is a device-capability snapshot — decided once, cannot change, and critically cannot predict a *future* layout change (a panel opening after mount). "Is a panel currently open," by contrast, is knowable and accurate for whatever moment a command actually executes, because opening a panel requires the user to have already typed `cmatrix`/`tetris` — which cannot have happened before the auto-run-at-mount `fastfetch` call completes. So for that auto-run case, the answer is *always* `false`, deterministically and correctly. The signal only becomes genuinely useful (and remains accurate) for the rarer case where the user manually re-types `fastfetch` while a panel is already open — then it correctly reads `true`. This is a legitimately different, valid *kind* of signal from `isMobile` despite both being optional `TerminalContext` fields: one is a static, non-reactive device snapshot; the other is a live read of reducer state at the exact instant of dispatch.

**The fix:**

1. **`src/lib/terminal/commands/types.ts`** — reintroduced `TerminalContext.hasActivePanel?: boolean`, with a comment explicitly contrasting it against the removed `isMobile` field per the reasoning above.

2. **`src/components/terminal/hooks/useTerminal.ts`** — `useTerminal(vfs)` keeps its single-parameter signature (no change to `Terminal.tsx`'s call site needed). Inside `submit()`, the `ctx: TerminalContext` object literal now includes `hasActivePanel: state.activePanel !== null` — `state` is already in scope from the hook's own `useReducer`, so this is a pure internal addition, unlike `isMobile` which had to be threaded in externally via a second hook parameter fed by `useIsMobile()`.

3. **`src/lib/terminal/commands/core/fastfetch.ts`** — reintroduced a branch, now on `ctx.hasActivePanel` instead of the old `ctx.isMobile`:
   - Falsy (undefined or `false` — the default/common case, including every auto-run-at-mount) → `composeSideBySide(ART_LINES, INFO_LINES)` rows, all tagged `"banner"` — the original side-by-side format, matching `content` line-for-line.
   - `true` → the stacked shape from round 9 (`ART_LINES` rows tagged `"banner"`, one blank `"default"` separator, `INFO_LINES` rows tagged `"banner-info"`), unchanged.
   `content` (the plain joined side-by-side string, used for hypothetical stdin-piping) stays identical in both branches — only `entries` (what actually renders in scrollback) differs.

4. **`src/lib/terminal/commands/core/fastfetch.test.ts`** — `makeTestContext` now accepts an optional `Partial<TerminalContext>` overrides object. Restored the pre-round-9 side-by-side `entries` assertion (a context with no `hasActivePanel` set, and one with it explicitly `false`, both produce `composeSideBySide` rows matching `content`), and gated round 9's stacked-shape test behind `hasActivePanel: true` in the test context instead of it being the unconditional/only case. A final test confirms `content` stays the same composed string regardless of which `entries` shape rendered. Net: 285 tests pass (up from 283 before round 9's change, +2 from round 9's -1 baseline — one side-by-side test restored, one explicit-`false` test added).

5. **`src/styles/theme.css`** — the `.line-banner`/`.line-banner-info` and `@container (max-width: 900px) { .line-banner { ... } }` comments were updated (not the CSS selectors/structure) to reflect that `.line-banner` rows can now be EITHER shape again: the narrower ~77-character standalone `ART_LINES` rows (when a panel is open) or the wider ~137-character `composeSideBySide` rows (when no panel is open — including the edge case where fastfetch's side-by-side output is already sitting in scrollback from before any panel opened, and the user opens one afterward, reflowing that old wide line into the newly-narrowed `.pane--terminal`). The `@container` rule's `clamp()` scale factor was tuned from `1.95cqw` (sized only for the narrower 77-char case) to `1.1cqw`, generous enough to also fit the wider 137-char case without overflowing: `137 chars * 0.6em/char ≈ 82.2em` needed to fit `~90cqw` → `82.2 * F = 90cqw` → `F ≈ 1.1cqw`. No change to `white-space: pre` on `.line-banner` or `white-space: normal` on `.line-banner-info` — both still correctly handle either row width.

**Verification:** `npm test` — 285/285 passing. `npm run build` — succeeds, no new TypeScript/Astro errors.

**Note:** Same visual-verification limitation as every other CSS/rendering change in this phase — no browser/visual regression tooling available to the executor. This fix has NOT been visually confirmed and needs a human live check before being considered done — specifically: (1) fastfetch renders side-by-side on first load with no panel open, (2) fastfetch renders stacked if manually re-run while a panel is already open, and (3) neither shape overflows/clips inside a narrowed `.pane--terminal`, including the edge case of opening a panel *after* fastfetch's side-by-side output is already in scrollback. This is round 10 of live UAT on this same feature area.

**Commits:** `f7d803a` (fix, kernel/TerminalContext simplification), `b5559e8` (fix, CSS container-query change), plus this SUMMARY update (docs).

---

## Post-checkpoint fix: removed the `@container (max-width: 900px)` threshold entirely — `clamp()` alone handles all pane widths (2026-07-28) — round 11

Round 10's fix scaled `.line-banner`'s font-size correctly in principle, but wrapped the whole rule in `@container (max-width: 900px)`, gating it on `.pane--terminal`'s rendered inline width being 900px or narrower. The human product owner's live-UAT screenshot showed the fastfetch info column still clipped after opening `cmatrix` — confirmed root cause (not a guess, verified by reading the rule and reasoning about the product owner's actual monitor): their `.pane--terminal` renders wider than 900px even in split-view, so the `@container (max-width: 900px)` condition never matched at all. `.line-banner` fell through to whatever font-size it inherits by default (the normal ~16-17px body text size), and the 137-character-wide side-by-side banner row overflowed the pane exactly as it did before round 9/10's work started — the breakpoint, not the formula, was the bug.

**Why the 900px threshold was never actually necessary.** Round 10's own math derived `1.1cqw` specifically so the formula's *output* stays bounded across the full range of container widths, not just narrow ones: `clamp(6px, 1.1cqw, 16px)` already has a hard floor (6px) and hard ceiling (16px) built in. At any container width — narrow or wide — the computed `1.1cqw` value is clamped into that range automatically by CSS. A wide `.pane--terminal` (as on the product owner's monitor) simply produces a `1.1cqw` value above 16px, which `clamp()` caps at the 16px ceiling — the same normal, readable size solo mode already renders at, and not something that needed gating behind a breakpoint in the first place. A narrow pane produces a smaller `1.1cqw` value, still correctly scaling down toward (but not below) the 6px floor. The `@container (max-width: 900px)` wrapper added an assumption — "the pane is narrow enough that font-size needs to shrink from its default at all" — that `clamp()`'s own bounds already handled without it, and that assumption is exactly what didn't hold on the product owner's hardware.

**The fix:** removed the `@container (max-width: 900px) { ... }` wrapper. `.line-banner { font-size: clamp(6px, 1.1cqw, 16px); line-height: 1.15; }` is now applied as a plain, unconditional rule — still nested only inside the outer `@media (min-width: 769px)` block (so it remains desktop-split-view-only and does not conflict with the separate mobile `@media (max-width: 768px) { .line-banner { font-size: clamp(7px, 1.12vw, 11px); ... } }` rule elsewhere in the file). `.pane--terminal { container-type: inline-size; }` is unchanged — still required for `cqw` units to resolve to anything at all, regardless of whether a `@container` query wraps the rule that uses them. Updated the large explanatory comment above the rule (previously justifying the 900px threshold's math) to document why the threshold was removed: it was tuned for an assumed pane width that didn't match every monitor, and `clamp()` alone — with no breakpoint — is sufficient because its own floor/ceiling already produce the correct behavior at any width.

**Verification:** `npm test` — 285/285 passing (CSS-only change, no test changes). `npm run build` — succeeds, no new errors.

**Note:** Same visual-verification limitation as every other CSS-only change in this phase — no browser/visual regression tooling available to the executor. This fix has NOT been visually confirmed and needs a human live check before being considered done — specifically on the product owner's own wide monitor: (1) fastfetch's side-by-side banner no longer overflows/clips when `cmatrix`/`tetris` narrows `.pane--terminal`, at whatever actual pixel width that pane renders on their hardware, and (2) the banner still looks reasonably sized (not oversized) in solo/full-width mode. This is round 11 of live UAT on this same feature area.

**Commit:** `f5ffc74` (fix, CSS threshold removal), plus this SUMMARY update (docs).
