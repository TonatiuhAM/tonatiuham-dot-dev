---
phase: 05-mobile-ux
plan: 01
subsystem: ui
tags: [tab-completion, react, terminal-input, kernel]

# Dependency graph
requires:
  - phase: 03-react-ui-level-1-commands
    provides: TerminalInput.tsx, useTerminal.ts, Terminal.tsx, command registry, VFS
provides:
  - "Kernel-pure computeCompletion(input, vfs) algorithm (D-01): position-0 command-name matching, position-N cwd-entry matching, unique/ambiguous/none discriminated result"
  - "Physical Tab key wired in TerminalInput.tsx: silent completion on unique match, scrollback candidate list on ambiguous match, silent no-op on no match"
  - "TerminalInputHandle imperative action API (triggerTab/triggerHistoryPrev/triggerHistoryNext) exposed via optional actionsRef prop, ready for Plan 05-02's mobile ChipBar to consume without touching TerminalInput.tsx internals"
  - "useTerminal's appendCompletionCandidates() — routes ambiguous candidate lists into scrollback as a single default-variant line (UI-SPEC Copywriting Contract)"
affects: [05-mobile-ux plan 02 (ChipBar), 05-mobile-ux plan 03, 05-mobile-ux plan 04]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "One completion implementation, two triggers (D-02): computeCompletion() is called from both the physical Tab keydown handler and (in a future plan) an imperative actionsRef.triggerTab() call — no duplicated logic"
    - "Imperative action ref assigned in the component's render body (not useEffect), so the ref always captures the latest render's closures — mirrors the pre-existing inputRef 'ref as plain prop' pattern instead of introducing React.forwardRef/useImperativeHandle"

key-files:
  created:
    - src/lib/terminal/completion/computeCompletion.ts
    - src/lib/terminal/completion/computeCompletion.test.ts
  modified:
    - src/components/terminal/TerminalInput.tsx
    - src/components/terminal/hooks/useTerminal.ts
    - src/components/terminal/Terminal.tsx

key-decisions:
  - "computeCompletion is kernel-pure (zero React imports), living under src/lib/terminal/completion/ alongside parser/vfs/commands, per the estructura.md kernel-purity rule"
  - "Ambiguous-match candidates render as a single space-separated default-variant scrollback line with no framing sentence, matching UI-SPEC's Copywriting Contract exactly"

patterns-established:
  - "Pattern: kernel algorithms consumed by multiple UI triggers expose a single pure function; UI components wire triggers to it without duplicating logic"

requirements-completed: [MOB-05]

# Metrics
duration: 25min
completed: 2026-07-21
---

# Phase 5 Plan 1: Kernel Tab-Completion Summary

**Kernel-pure `computeCompletion()` algorithm (position-0 commands / position-N cwd entries) wired to the physical Tab key in TerminalInput.tsx, with a `TerminalInputHandle` imperative API left ready for Plan 05-02's mobile ChipBar to consume the same logic.**

## Performance

- **Duration:** 25 min
- **Started:** 2026-07-21T03:40:00Z
- **Completed:** 2026-07-21T04:04:53Z
- **Tasks:** 2
- **Files modified:** 5 (2 created, 3 modified)

## Accomplishments
- `computeCompletion(input, vfs)` implements the D-01 algorithm exactly: splits input on whitespace, matches position 0 against `getAllCommands()`, matches any other position against `vfs.ls()` of the current cwd, returns a discriminated `{type: "none" | "unique" | "ambiguous"}` result, sorted alphabetically for ambiguous matches
- 5 passing test cases cover unique/ambiguous/none at both position 0 and position N (`computeCompletion.test.ts`)
- Physical Tab key in `TerminalInput.tsx` triggers real completion: unique match silently completes the input, ambiguous match appends a candidate-list scrollback line via `onAmbiguousCompletion`, no match is a silent no-op
- `TerminalInputHandle` (`triggerTab`/`triggerHistoryPrev`/`triggerHistoryNext`) exposed via an optional `actionsRef` prop — the ArrowUp/ArrowDown handler bodies were factored into `recallPrev()`/`recallNext()` so both the keyboard branches and the future imperative handle share identical logic
- `useTerminal.appendCompletionCandidates()` added to `UseTerminalResult`, dispatching `APPEND_LINES` with a single default-variant, space-joined candidate line

## Task Commits

Each task was committed atomically (TDD gate sequence: test -> feat):

1. **Task 1: Kernel tab-completion algorithm (D-01)** - `418d1d9` (test), `9136527` (feat)
2. **Task 2: Wire physical Tab key, expose action handle, route ambiguous matches to scrollback** - `b85e18d` (feat)

**Plan metadata:** committed alongside this SUMMARY (see final commit)

_Note: Task 1 followed the full RED/GREEN TDD cycle (no REFACTOR commit needed — implementation matched the target shape on first pass)._

## Files Created/Modified
- `src/lib/terminal/completion/computeCompletion.ts` - Kernel-pure D-01 completion algorithm; zero React imports
- `src/lib/terminal/completion/computeCompletion.test.ts` - 5 unique/ambiguous/none test cases at position 0 and position N
- `src/components/terminal/TerminalInput.tsx` - Tab keydown branch, `completeTab()`, `recallPrev()`/`recallNext()` factoring, `TerminalInputHandle` interface + `actionsRef` render-body assignment
- `src/components/terminal/hooks/useTerminal.ts` - `appendCompletionCandidates()` added to `UseTerminalResult`
- `src/components/terminal/Terminal.tsx` - `vfs` and `onAmbiguousCompletion` props wired to `<TerminalInput>`

## Decisions Made
None beyond what's already captured in Key Decisions above — plan executed exactly as specified, including the explicit choice to leave `actionsRef` unconsumed at the `<TerminalInput>` call site in `Terminal.tsx` until Plan 05-02 introduces `ChipBar.tsx`.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. The `.planning/` directory (gitignored per project convention) was not present in this worktree checkout at spawn time — it was synced from the main repo's `.planning/` before reading plan/context files, a worktree-mechanics step outside the plan's own scope, not a plan deviation.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- `TerminalInputHandle` (`triggerTab`/`triggerHistoryPrev`/`triggerHistoryNext`) and the `vfs`/`onAmbiguousCompletion` props are ready for Plan 05-02's `ChipBar.tsx` to consume via `actionsRef` without any further changes to `TerminalInput.tsx`'s internals
- `npm test` (264 tests, 39 files) and `npm run build` both pass with no regressions
- No blockers for subsequent Phase 5 plans

---
*Phase: 05-mobile-ux*
*Completed: 2026-07-21*

## Self-Check: PASSED

All created files exist on disk and all recorded commit hashes (418d1d9, 9136527, b85e18d, 88c7d00) are present in `git log --oneline --all`.
