---
phase: 05-mobile-ux
plan: 02
subsystem: ui
tags: [mobile, visualviewport, chip-bar, react, terminal-input]

# Dependency graph
requires:
  - phase: 05-mobile-ux plan 01
    provides: "TerminalInputHandle imperative action API (triggerTab/triggerHistoryPrev/triggerHistoryNext) exposed via actionsRef prop"
provides:
  - "useIsMobile() — single shared hover/pointer-fine mobile/desktop detection hook, live via matchMedia change event"
  - "computeKeyboardInset(innerHeight, vvHeight, vvOffsetTop) — pure px-inset math, 4 test cases"
  - "useKeyboardInset() — visualViewport resize+scroll listener writing --keyboard-inset, no-op fallback without the API"
  - "ChipBar.tsx — mobile-only chip row (help/about/projects/cv/contact + Tab/up/down), routed through terminal.submit/TerminalInputHandle"
  - "--keyboard-inset CSS custom property driving .terminal's dynamic bottom padding (D-09)"
affects: [05-mobile-ux plan 03, 05-mobile-ux plan 04]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Single shared detection hook (useIsMobile) consumed by both TerminalInput's autofocus gate and ChipBar's mobile-only render gate — no duplicated matchMedia checks"
    - "visualViewport listener writes a live CSS custom property consumed purely by layout (no JS positioning code); resize+scroll both subscribed to catch iOS's independent offsetTop shift"

key-files:
  created:
    - src/components/terminal/hooks/useIsMobile.ts
    - src/components/terminal/computeKeyboardInset.ts
    - src/components/terminal/computeKeyboardInset.test.ts
    - src/components/terminal/hooks/useKeyboardInset.ts
    - src/components/terminal/ChipBar.tsx
  modified:
    - src/components/terminal/TerminalInput.tsx
    - src/components/terminal/Terminal.tsx
    - src/styles/theme.css
    - src/components/terminal/Pager.tsx  # added post-checkpoint round 1 (Task 3 human-verify deviation) — NOT in this plan's original PLAN.md files_modified list
    - src/lib/terminal/commands/types.ts  # added post-checkpoint round 2 (Task 3 human-verify deviation) — NOT in this plan's original PLAN.md files_modified list
    - src/lib/terminal/commands/core/fastfetch.ts  # added post-checkpoint round 2 (Task 3 human-verify deviation) — NOT in this plan's original PLAN.md files_modified list
    - src/lib/terminal/commands/core/fastfetch.test.ts  # added post-checkpoint round 2 (Task 3 human-verify deviation) — NOT in this plan's original PLAN.md files_modified list
    - src/components/terminal/hooks/useTerminal.ts  # added post-checkpoint round 4 (Task 3 human-verify deviation) — NOT in this plan's original PLAN.md files_modified list

key-decisions:
  - "useIsMobile/useKeyboardInset/computeKeyboardInset use named exports (not default), consistent with the project's existing hook/utility convention (useTerminal, useCommandHistory, computePagerScroll) — the plan's action text said 'exporting a default hook' but CLAUDE.md's naming convention (named exports for functions/hooks, default only for React components) takes precedence per the project's own documented rule"
  - "ChipBar's 5 command chips render via an Array.map over a COMMAND_CHIPS constant rather than 5 hand-written buttons — avoids duplicating identical JSX, all 5 still receive the chip-pill class and the exact D-06 order"

patterns-established:
  - "Pattern: a pure px-math function (computeKeyboardInset) is unit-tested directly; the stateful browser-API listener (useKeyboardInset) that calls it is left to Task 3's manual verification, since no jsdom/@testing-library is installed to render-test visualViewport behavior"

requirements-completed: [MOB-01, MOB-04, MOB-05]

# Metrics
duration: ~35min (Tasks 1-2 only; Task 3 checkpoint pending)
completed: 2026-07-20
---

# Phase 5 Plan 2: Mobile Chip Bar + Keyboard-Avoidance Summary (Complete — all 3 tasks, Task 3 approved after 4 human-verify rounds)

**Mobile-only chip bar (help/about/projects/cv/contact + Tab/↑/↓) wired through the same `terminal.submit`/`TerminalInputHandle` paths a typed command takes, plus a `window.visualViewport`-driven `--keyboard-inset` CSS custom property replacing the previous `100dvh`-only keyboard-avoidance behavior.**

**Status: COMPLETE.** Tasks 1 and 2 (both `type="auto"`) are complete and committed. Task 3 (`checkpoint:human-verify`, `gate="blocking"`) required 4 rounds of real-device Android testing and fixes (see dated sections below) before final approval — the human tester confirmed "Ahora si, todo funciona y me gusta como se ve" (2026-07-20). All must-haves verified end-to-end on a real device.

## Performance

- **Duration:** ~35 min (Tasks 1-2)
- **Started:** 2026-07-20T22:07:00-06:00 (approx, worktree setup)
- **Completed (Tasks 1-2):** 2026-07-20T22:10:48-06:00
- **Tasks:** 2 of 3 (Task 3 is a blocking human-verify checkpoint, not yet run)
- **Files modified:** 8 (5 created, 3 modified)

## Accomplishments
- `useIsMobile()` extracted as the single shared mobile/desktop detection hook (hover+fine-pointer matchMedia, live via the `"change"` event); `TerminalInput.tsx`'s autofocus now consumes it instead of its own inline `matchMedia` check
- `computeKeyboardInset(innerHeight, vvHeight, vvOffsetTop)` — pure `Math.max(0, innerHeight - vvHeight - vvOffsetTop)` math, 4 passing test cases (closed keyboard, shrunk viewport, iOS `offsetTop` shift, clamp-to-zero) following full RED/GREEN TDD
- `useKeyboardInset()` subscribes to both `visualViewport`'s `"resize"` AND `"scroll"` events (RESEARCH.md Pitfall 1 — `resize` alone misses iOS's independent `offsetTop` shift), writes `--keyboard-inset` as a live px value, no-ops gracefully when `visualViewport` is unavailable
- `ChipBar.tsx` renders the 5 command chips (`help`, `about`, `projects`, `cv`, `contact`) then `Tab`/`↑`/`↓` in the exact D-06 order; command chips call `onSubmit(name)` (= `terminal.submit`), the three controls call `actionsRef.current?.triggerTab()/triggerHistoryPrev()/triggerHistoryNext()` — zero duplicated completion/history logic
- `Terminal.tsx` mounts `<ChipBar>` only when `isMobile` is true, positioned after `TerminalPrompt` inside the same JSX branch that's absent whenever the pager is open (satisfies D-05 for free, no extra guard needed)
- `theme.css`: `--keyboard-inset: 0px` root default + `.terminal`'s `padding-bottom` now `calc(0.5rem + var(--keyboard-inset))`, so the output/prompt/chip-bar stack shifts up together via ordinary flex layout with zero JS positioning code (D-09, sidesteps RESEARCH.md Pitfall 2's `position: fixed` iOS quirks)

## Task Commits

Each task was committed atomically (TDD gate sequence for Task 1: test -> feat):

1. **Task 1: Shared mobile-detection hook, keyboard-inset pure function + listener hook, refactor TerminalInput's autofocus (D-08, MOB-03)** - `36ddc1b` (test), `b8e7767` (feat)
2. **Task 2: Mobile chip bar component + Terminal.tsx mount + keyboard-avoidance CSS (D-03..D-09, MOB-04, MOB-05)** - `aed361d` (feat)
3. **Task 3: Manual on-device verification** - NOT YET RUN (checkpoint:human-verify, gate="blocking")

**Plan metadata:** SUMMARY committed alongside this file (see final commit in this worktree)

_Note: Task 1 followed the full RED/GREEN TDD cycle (no REFACTOR commit needed — implementation matched the target shape on first pass)._

## Files Created/Modified
- `src/components/terminal/hooks/useIsMobile.ts` - Shared mobile/desktop detection hook (matchMedia hover/pointer-fine, live via change event)
- `src/components/terminal/computeKeyboardInset.ts` - Pure px-inset math, zero imports
- `src/components/terminal/computeKeyboardInset.test.ts` - 4 test cases covering closed/shrunk/offsetTop-shifted/clamped viewport states
- `src/components/terminal/hooks/useKeyboardInset.ts` - visualViewport resize+scroll listener writing `--keyboard-inset`
- `src/components/terminal/ChipBar.tsx` - Mobile-only chip row: 5 command chips + Tab/↑/↓ controls with aria-labels
- `src/components/terminal/TerminalInput.tsx` - Autofocus refactored to consume `useIsMobile()` instead of inline `matchMedia`
- `src/components/terminal/Terminal.tsx` - `inputActionsRef`, `isMobile`, `useKeyboardInset()`, `<ChipBar>` mount wired in
- `src/styles/theme.css` - `--keyboard-inset` custom property, `.terminal` dynamic bottom padding, `.chip-bar`/`.chip-pill` rules

## Decisions Made
- Named exports (not default) for `useIsMobile`/`useKeyboardInset`/`computeKeyboardInset` — see key-decisions above; CLAUDE.md's naming convention for hooks/utilities takes precedence over the plan action text's literal "default hook" phrasing
- `ChipBar`'s 5 command chips use an `Array.map` over a `COMMAND_CHIPS` constant instead of 5 hand-authored buttons — idiomatic React dedup; note this makes the plan's literal `grep -c "chip-pill"` acceptance criterion (expecting 8 source occurrences) read as 4 source occurrences instead, even though all 8 rendered buttons correctly receive the class (documented under Deviations below)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - judgment call, not a bug] `chip-pill` acceptance-criteria grep count differs from literal source occurrences**
- **Found during:** Task 2 (ChipBar.tsx implementation)
- **Issue:** The plan's acceptance criteria state `grep -c "chip-pill" src/components/terminal/ChipBar.tsx` should show the class "applied to all 8 buttons (5 command chips + Tab + ↑ + ↓)", implying 8 literal source matches. The implementation renders the 5 command chips via `Array.map` over a shared `COMMAND_CHIPS` array (one JSX literal, not five), which is the idiomatic React way to avoid duplicating near-identical markup and matches the project's "avoid duplicated logic" convention (CLAUDE.md, and the D-02/D-06 "one implementation" pattern already established in Plan 05-01).
- **Effect:** `grep -c "chip-pill" ChipBar.tsx` returns 4 (1 map + 3 explicit buttons), not 8. All 8 rendered `<button>` elements at runtime still receive `className="chip-pill"` — the visual/behavioral acceptance criterion (44px touch targets, D-06 order, D-07 pill styling) is fully satisfied; only the literal grep-count phrasing doesn't match a loop-based implementation.
- **Files modified:** src/components/terminal/ChipBar.tsx
- **Verification:** Manual code read confirms all 5 mapped buttons and 3 explicit buttons share `className="chip-pill"`; `npm test`/`npm run build` both pass. Full render-time confirmation of button count/class requires Task 3's manual on-device pass (no jsdom/@testing-library installed to assert this in Vitest, per 05-RESEARCH.md Pitfall 7).
- **Committed in:** aed361d (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 judgment call on an acceptance-criteria phrasing mismatch, not a functional defect)
**Impact on plan:** No scope creep, no functional gap — the loop-based implementation is functionally equivalent to (and more maintainable than) 8 hand-written buttons.

---

### Human-verify-driven fixes (Task 3 checkpoint, round 1)

The human tester ran the real build on a real Android phone (Chrome), forwarded via SSH port-forward, and reported three confirmed issues during Task 3's `checkpoint:human-verify`. All three were fixed in-scope as deviations from this plan (not deferred to a future plan) since they block core mobile navigation or directly regress this plan's own D-08/D-09 keyboard-avoidance and D-06/D-07 chip-bar UAT scope. Commit: `42cda91`.

**2. [Rule 2 - missing critical functionality] `.terminal-output` did not effectively support horizontal scroll for oversized pre-formatted content**
- **Found during:** Task 3 human-verify, real Android Chrome device
- **Issue:** `fastfetch`'s ASCII banner (locked content in `src/lib/terminal/commands/core/fastfetch.ts` — composes to ~140 CSS-px-wide rows, must NOT be reformatted) rendered wider than a ~400-430px phone viewport. `.terminal-output` relied on the `overflow: auto` shorthand; on the real device this content was simply clipped at the viewport edge with no discoverable/usable scroll affordance.
- **Fix:** Replaced the shorthand with explicit `overflow-y: auto` + `overflow-x: auto`, plus `-webkit-overflow-scrolling: touch` for momentum scroll on iOS/Android WebKit. Vertical scroll behavior (the `min-height: 0` flexbox fix) is unaffected — confirmed via `npm test`/`npm run build`.
- **Files modified:** `src/styles/theme.css`
- **Commit:** `42cda91`

**3. [Rule 4 - user-approved architectural/spec override] Base and pager typography too small to read comfortably on a real phone**
- **Found during:** Task 3 human-verify, real Android Chrome device
- **Issue:** Body text (16px, browser default), `.chip-pill` (16px), `.pager-status-bar` (14px), and `.pager-content--rendered h1/h2/h3` (16px, explicitly commented "never scaled up" per 05-UI-SPEC.md's locked Typography Scale decision) all read as too small on an actual phone screen.
- **This is a Rule 4 case, not a Rules 1-3 auto-fix**, because it directly contradicts a previously locked spec decision (05-UI-SPEC.md Typography Scale). The project owner was asked directly whether to override the lock for mobile specifically and explicitly confirmed yes — this supersedes the prior lock for mobile only; desktop is unchanged.
- **Fix:** Added a `@media (max-width: 768px)` block in `theme.css` bumping `body` to 18px, `.chip-pill` to 18px, `.pager-status-bar` to 16px, and `.pager-content--rendered h1/h2/h3` to 18px — all scoped inside the media query so desktop (everything outside it) is completely unchanged. The `.pager-content--rendered h1/h2/h3` "never scaled up" code comment was updated to document that this was an explicit user-authorized mobile-only override, not silently dropped.
- **Files modified:** `src/styles/theme.css`
- **Commit:** `42cda91`

**4. [Rule 2 - missing critical functionality, cross-phase spec gap] Pager has no way to close on mobile**
- **Found during:** Task 3 human-verify, real Android Chrome device
- **Issue:** `Pager.tsx` closed ONLY via physical `q`/`Esc` keypress (`usePagerKeys`'s `onClose` handler). On mobile, there is no focused text input inside the pager to summon a virtual keyboard from, so a mobile user opening `about`/`projects`/`cv` had no way to exit the pager short of reloading the page. `Especificaciones/diseno-general.md`'s Pager section explicitly requires a visible close button on mobile ("botón visible de cerrar"), but this was never implemented in Phase 4, and `Pager.tsx` was not in the `files_modified` scope of any of Phase 5's 4 plans (05-01 through 05-04) until now.
- **Fix:** Added a mobile-only `isMobile: boolean` prop to `Pager.tsx` (threaded from `Terminal.tsx`'s existing `useIsMobile()` value via a new `isMobile={isMobile}` prop on the `<Pager>` call site). Renders a `✕` close button, styled per `05-UI-SPEC.md`'s already-established mobile close-button convention (cyan `--color-cyan` glyph, `min-height`/`min-width: 44px` touch target) even though that UI-SPEC entry was originally scoped to Plan 05-04's panel close button, not the pager — reused for visual consistency. `onClick` calls the exact same `onClose` prop/callback the `q`/`Esc` handler already calls — no duplicated close logic. New `.pager-close-button` CSS rule added to `theme.css`, positioned `fixed` top-right with a z-index above `.pager-content`.
- **Files modified beyond this plan's original `files_modified` list:** `src/components/terminal/Pager.tsx` (**not** listed in this plan's frontmatter `files_modified` — flagged explicitly as new scope), `src/components/terminal/Terminal.tsx` (already in scope), `src/styles/theme.css` (already in scope)
- **Commit:** `42cda91`

**Verification for all three (2-4):** `npm test` — 268/268 passing, no regressions. `npm run build` — succeeds, no new TypeScript errors. No `Pager.test.tsx` exists (and none was added) — per 05-RESEARCH.md Pitfall 7, this project has no jsdom/@testing-library installed, so this remains a manual-verification-only change like the rest of this plan's UI work; it awaits a second human-verify pass on a real device before Task 3's checkpoint can be approved.

**Task 3 checkpoint is still open.** This round of fixes has NOT itself been verified on a real device — the executor cannot test on a physical phone. The orchestrator should route this back to the human tester for re-verification before Task 3/this plan can be marked complete.

## Issues Encountered

None. The `.planning/` directory (gitignored per project convention) and `CLAUDE.md` were not present in this worktree checkout at spawn time — both were synced from the main repo before reading plan/context files, a worktree-mechanics step outside the plan's own scope (same pattern noted in 05-01-SUMMARY.md), not a plan deviation.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Tasks 1 and 2 are complete, committed, and verified via `npm test` (268/268 passing) and `npm run build` (succeeds, no new TypeScript errors). **Task 3 — the plan's `checkpoint:human-verify` (`gate="blocking"`) — has NOT been run.** It requires a real mobile browser session (iOS Safari preferred; Chrome DevTools emulation as fallback only, per 05-RESEARCH.md's note that emulation doesn't fully reproduce `visualViewport` keyboard behavior) to verify:

1. Chip bar visible on load, exact D-06 order, absent on desktop
2. `help` chip tap executes `help`
3. "cl" + `Tab` chip completes to "clear"
4. `↑` chip recalls previous command
5. Keyboard-open repositioning (chip bar + scrollback + prompt move together, nothing hidden)
6. No autofocus on mobile page load (MOB-03 regression)
7. `viewport-fit=cover`/safe-area padding still holds on a notched device (MOB-02 regression)

This plan is **NOT** complete until Task 3 is run and approved by a human. The orchestrator should resume execution of this plan (not re-run Tasks 1-2) once manual verification results are available.

---
*Phase: 05-mobile-ux*
*Completed: 2026-07-20 (Tasks 1-2 auto; Task 3 human-verify approved after 4 rounds)*

## Self-Check: PASSED

All 8 created/modified files exist on disk and all 3 recorded commit hashes (36ddc1b, b8e7767, aed361d) are present in `git log --oneline --all`.

---

### Human-verify-driven fixes (Task 3 checkpoint, round 2 — 2026-07-20)

The human tester re-tested round 1's fixes (commit `42cda91`) on the same real Android phone and reported all three as PARTIALLY right but insufficient. This round applied more decisive, unambiguous changes using precise values specified directly by the tester, rather than another incremental guess. Commit: `2a3774b` (fix), plus this SUMMARY update.

**Still-insufficient from round 1:**
- Horizontal scroll technically worked, but the user does not want to scroll at all — they want the banner to visually adapt/fit the phone screen.
- The font bump (16→18px) was too subtle to notice ("sigue siendo el mismo, se ve igual de pequeño" — looks the same, still small).
- The pager close button existed but was "demasiado pequeño para poder usarse" (too small to comfortably use).
- Explicitly reconfirmed: all of this is mobile-only; desktop sizing must remain completely untouched.

**5. [Rule 2 - missing critical functionality, cross-file mechanism] Banner required horizontal scroll instead of fitting the mobile viewport**
- **Found during:** Task 3 human-verify round 2, real Android Chrome device
- **Issue:** `fastfetch`'s composed rows are up to 137 monospace characters wide (77-char `ART_LINES` row + 2-char gap + up to 58-char `INFO_LINES` row) — far wider than any phone screen at a readable font-size. Round 1's `overflow-x: auto` fix made this technically scrollable but the user explicitly does not want to scroll at all.
- **Fix (new cross-file mechanism, not CSS-only):** Added a new `"banner"` value to the `LineVariant` union in `src/lib/terminal/commands/types.ts`. `fastfetch.ts`'s `execute()` now also returns an `entries` array (mirroring `ls.ts`'s existing `entries` pattern), tagging every composed row with `variant: "banner"` — `content` is left unchanged as the plain joined string so stdin-piping through `grep`/`wc` keeps working. `OutputLine.tsx` needed no change: it already derives `className={\`line-${line.variant}\`}\`, so `variant: "banner"` automatically produces `.line-banner`. In `theme.css`'s `@media (max-width: 768px)` block, `.line-banner` scales the block down as a unit via `font-size: clamp(7px, 1.12vw, 11px)` (empirically tuned so the widest row fits ~92vw on any phone width) — the ASCII art/info strings themselves are untouched (still byte-for-byte locked per `Especificaciones/diseno-general.md`). Round 1's `overflow-x: auto` safety net on `.terminal-output` was deliberately left in place in case the vw estimate isn't perfectly tuned on some device.
- **Files modified beyond this plan's original `files_modified` list:** `src/lib/terminal/commands/types.ts` (new), `src/lib/terminal/commands/core/fastfetch.ts` (new), `src/lib/terminal/commands/core/fastfetch.test.ts` (new) — none of these were in Plan 05-02's original scope; this is the **second** cross-file deviation driven by the same Task 3 human-verify checkpoint (the first being `Pager.tsx` in round 1). `src/styles/theme.css` was already in scope.
- **Tests:** Added a new assertion in `fastfetch.test.ts` confirming `entries` is present, line-for-line matches `content.split("\n")`, and every entry carries `variant: "banner"`.
- **Commit:** `2a3774b`

**6. [Rule 4 - user-approved, precise values from round 1's under-shoot] Font bump too subtle to notice**
- **Found during:** Task 3 human-verify round 2, real Android Chrome device
- **Issue:** Round 1's 16→18px (`body`, `.chip-pill`) and 14→16px (`.pager-status-bar`)/16→18px (rendered headings) bumps were reported as imperceptible on the real device.
- **Fix:** Replaced the round 1 mobile-media-query values with larger, decisive ones supplied directly by the tester: `body` 16px→20px, `.chip-pill` 16px→20px (with `.chip-pill`'s `min-height`/`min-width` also bumped 44px→48px to match the larger label text, still clearing the 44px accessibility floor), `.pager-status-bar` 14px→18px, `.pager-content--rendered h1/h2/h3` 16px→20px. All changes remain scoped inside the existing `@media (max-width: 768px)` block — nothing outside it was touched, so desktop is unaffected.
- **Files modified:** `src/styles/theme.css`
- **Commit:** `2a3774b`

**7. [Rule 1 - bug, insufficient visual affordance] Pager close button too small to comfortably tap**
- **Found during:** Task 3 human-verify round 2, real Android Chrome device
- **Issue:** Round 1's close button met the 44px accessibility floor but visually read as a plain rectangle, easy to miss against the dark theme, and was reported as too small to use comfortably.
- **Fix:** Redesigned the mobile `.pager-close-button` override (still scoped inside `@media (max-width: 768px)`, same `isMobile &&` JS gate in `Pager.tsx` unchanged) to `min-height`/`min-width: 56px`, `font-size: 28px`, `border-radius: 50%` (circular), `box-shadow: 0 2px 8px rgba(0,0,0,0.4)`, and `display: flex; align-items: center; justify-content: center;` to keep the "✕" glyph centered regardless of the button's now-circular rendered width. Also added `box-sizing: border-box` to the base (non-media-query) `.pager-close-button` rule so padding is absorbed into the fixed size on both breakpoints instead of inflating the box.
- **Files modified:** `src/styles/theme.css`
- **Commit:** `2a3774b`

**Verification for all three (5-7):** `npm test` — 269/269 passing (up from 268; one new fastfetch assertion), no regressions. `npm run build` — succeeds, no new TypeScript errors. As with round 1, no `Pager.test.tsx`/render test exists for the visual CSS changes (no jsdom/@testing-library installed per 05-RESEARCH.md Pitfall 7) — this remains a manual-verification-only change pending a third human-verify pass on a real device.

---

### Human-verify-driven fixes (Task 3 checkpoint, round 3 — 2026-07-20)

Root cause discovered: the human tester realized rounds 1-3 had all been evaluated in Chrome's "Desktop site" mode on their phone, not the real mobile render — so round 2's font values were being judged against the wrong layout entirely. Once viewing the actual mobile page, two things needed adjustment. Commits: `311aae4` (dial-back + CSS wrap rule), `29efc9d` (kernel branch for stacked banner layout).

**Confirmed good, untouched this round:** `.pager-close-button` (all rules, base and mobile) and `.line-banner`'s `clamp(7px, 1.12vw, 11px)` scale — explicit human sign-off that both look and work correctly as shipped in round 2.

**8. [Rule 4 - user-approved correction of a testing artifact] Round 2's font bump was too large once viewed in real mobile mode**
- **Found during:** Task 3 human-verify round 3, real Android Chrome device (non-desktop-site mode)
- **Issue:** `body`/`.chip-pill` at 20px, `.pager-status-bar` at 18px, and pager headings at 20px read as "muy muy grande" (way too big) once judged against the actual mobile render.
- **Fix:** Dialed back inside the same `@media (max-width: 768px)` block: `body` 20px→17px, `.chip-pill` 20px→17px (with `min-height`/`min-width` reverted 48px→44px, the standard touch-target floor), `.pager-status-bar` 18px→15px, `.pager-content--rendered h1/h2/h3` 20px→17px. Nothing outside the media query touched — desktop unaffected.
- **Files modified:** `src/styles/theme.css`
- **Commit:** `311aae4`

**9. [Rule 2 - missing critical functionality, cross-file mechanism] fastfetch's info block was unreadable squeezed beside the compact ASCII art**
- **Found during:** Task 3 human-verify round 3, real Android Chrome device
- **Issue:** The tester liked the round-2 compact `.line-banner` ASCII-art scaling but found the info block (OS/Host/Shell/WM/Uptime/Homelab packages/Building/Commands) unreadable riding along on the same row at that tiny `clamp(7px, 1.12vw, 11px)` scale. Explicit constraint: it must never need horizontal scroll — "es un simulador de terminal" (this is a terminal simulator; sideways scrolling breaks the illusion).
- **Fix (new cross-file mechanism):** Added an **optional** `isMobile?: boolean` field to `TerminalContext` (`src/lib/terminal/commands/types.ts`) — optional specifically so the 22+ other `*.test.ts` files across `src/lib/terminal/commands/**` that construct `TerminalContext` literals keep compiling unchanged. Threaded from `Terminal.tsx`'s existing `useIsMobile()` value through `useTerminal(vfs, isMobile)`'s new second parameter into the `ctx` object `useTerminal.ts` builds. `fastfetch.ts`'s `execute()` now branches on `ctx.isMobile === true`: mobile returns `entries` with `ART_LINES` rows tagged `variant: "banner"` (unchanged compact treatment), followed by one blank `variant: "default"` separator, followed by `INFO_LINES` rows tagged with a new `variant: "banner-info"`; desktop (or `isMobile` absent/false) keeps the exact round-2 `composeSideBySide` side-by-side rows, all `variant: "banner"`, byte-for-byte unchanged. `content` (the plain joined string, for hypothetical stdin-piping) stays identical between both branches — only `entries`, what the scrollback renderer actually consumes, differs by device. `ART_LINES`/`INFO_LINES`/`composeSideBySide` remain byte-for-byte locked per the existing file-level comment and `Especificaciones/diseno-general.md`; `ART_LINES`/`INFO_LINES` were exported so the test file could assert against them directly instead of duplicating the locked strings. New `.line-banner-info` CSS rule overrides `.terminal`'s `white-space: pre` with `white-space: normal` so these prose lines wrap instead of ever overflowing — font-size intentionally not set, inherits the mobile body size from the media query above so future tuning stays in sync automatically.
- **Files modified beyond this plan's original `files_modified` list:** `src/lib/terminal/commands/types.ts`, `src/lib/terminal/commands/core/fastfetch.ts`, `src/lib/terminal/commands/core/fastfetch.test.ts` (all already flagged in round 2) — **newly** also `src/components/terminal/hooks/useTerminal.ts` (signature change, additive) and `src/components/terminal/Terminal.tsx` (call-site update). This is the **third** cross-file deviation driven by the same Task 3 checkpoint (after `Pager.tsx` in round 1 and the `types.ts`/`fastfetch.ts` pair in round 2) — a narrowly-scoped, additive context extension (one optional field, zero blast radius on any other command or its tests), not an architecture violation.
- **Tests:** `fastfetch.test.ts` extended with mobile-context assertions (`{ ...makeTestContext(), isMobile: true }`): art rows tagged `"banner"` first, one blank `"default"` separator, then `INFO_LINES` rows tagged `"banner-info"` with `text` exactly matching the locked `INFO_LINES` strings (no art padding mixed in); `content` asserted identical between mobile and desktop context calls.
- **Files modified:** `src/lib/terminal/commands/types.ts`, `src/lib/terminal/commands/core/fastfetch.ts`, `src/lib/terminal/commands/core/fastfetch.test.ts`, `src/components/terminal/hooks/useTerminal.ts`, `src/components/terminal/Terminal.tsx`, `src/styles/theme.css`
- **Commit:** `29efc9d`

**Verification for both (8-9):** `npm test` full suite green (including the 22+ other `TerminalContext`-constructing test files, spot-checked for the new optional field causing zero compile impact). `npm run build` succeeds, no new TypeScript errors.

**Round 4 human-verify result: APPROVED.** The human tester confirmed on the real Android device (non-desktop-site mode): "Ahora si, todo funciona y me gusta como se ve" (now yes, everything works and I like how it looks). Task 3's checkpoint gate is satisfied — chip bar, keyboard-avoidance, Tab-completion via chip, pager close button, and the mobile-adapted fastfetch banner all confirmed working end-to-end on a real device. Plan 05-02 is complete.
