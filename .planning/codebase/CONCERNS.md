# Codebase Concerns

**Analysis Date:** 2026-07-15

---

## Tech Debt

**Parser: tokenizer produces output that is immediately discarded**
- Issue: `parse()` calls `tokenize(input)` and assigns the result to `_tokens`, then ignores it entirely and returns a hardcoded empty `ParsedCommand { name: "", args: [], flags: {} }`. The lexer itself also ignores its `_input` parameter and always returns `[]`.
- Files: `src/lib/terminal/parser/parser.ts`, `src/lib/terminal/parser/lexer.ts`
- Impact: Every command submitted to the terminal resolves to `name: ""`, which the executor cannot find in the registry, so it prints `command not found: ` (empty string) for every input. The terminal is non-functional.
- Fix approach: Implement `tokenize` first (character-by-character state machine per spec section 2), then wire `_tokens` into real parsing logic in `parse()`.

**VFS: `buildTree` is a stub that always returns an empty root**
- Issue: `buildTree()` in `build-tree.ts` is marked with a TODO and returns a `DirNode` with `children: []`. The entire virtual filesystem tree — all content files, directories, trap easter eggs — never gets populated.
- Files: `src/lib/terminal/vfs/build-tree.ts`, `src/lib/terminal/vfs/root.ts`
- Impact: `ls`, `cd`, and `cat` will never find any nodes because the tree is always empty at runtime.
- Fix approach: Implement the body using `import.meta.glob("../../content/vfs/**/*.md")` as noted in the TODO. Map glob paths to `DirNode`/`FileNode` tree structure. Attach to `ROOT.children` from `root.ts`.

**VFS class: all methods are stubs returning failure values**
- Issue: `VFS.resolve()` always returns `null`, `ls()` always returns `[]`, `cd()` always returns `{ ok: false, error: "not implemented" }`, and `cat()` always returns `{ ok: false, error: "not implemented" }`.
- Files: `src/lib/terminal/vfs/vfs.ts`
- Impact: All commands that interact with the filesystem (`ls`, `cd`, `cat`, and any future navigation command) are inoperable.
- Fix approach: Implement each method using the pure helper functions defined in the spec (`resolvePath`, `getNode` from section 8.3 of `Especificaciones/parser.md`).

**Commands: all core command `execute` handlers are empty no-ops**
- Issue: `ls`, `cd`, `cat`, `whoami`, and `help` all have `execute(_ctx) {}` — a function that does nothing and returns nothing.
- Files: `src/lib/terminal/commands/core/ls.ts`, `src/lib/terminal/commands/core/cd.ts`, `src/lib/terminal/commands/core/cat.ts`, `src/lib/terminal/commands/core/whoami.ts`, `src/lib/terminal/commands/core/help.ts`
- Impact: The terminal accepts these command names but produces zero output.
- Fix approach: Implement each command body, calling `ctx.vfs.ls()`, `ctx.vfs.cd()`, `ctx.vfs.cat()`, and `ctx.print()` as appropriate. Requires the VFS stubs to be implemented first.

**Fun commands (`cmatrix`, `tetris`) are no-ops and not registered**
- Issue: Both `execute` handlers are empty. Neither command is imported or registered anywhere in the registry — `registry.ts` has no `register()` calls at all.
- Files: `src/lib/terminal/commands/fun/cmatrix.ts`, `src/lib/terminal/commands/fun/tetris.ts`, `src/lib/terminal/commands/registry.ts`
- Impact: Typing `cmatrix` or `tetris` results in "command not found" even once the parser is working.
- Fix approach: Add `register()` calls for every command (core + fun) in `registry.ts` or in an initialization module loaded at app startup.

**React components: all UI components return `null`**
- Issue: `Terminal.tsx`, `TerminalInput.tsx`, `TerminalOutput.tsx`, and `TerminalPrompt.tsx` all return `null`. The hooks `useTerminal` and `useCommandHistory` also return no-op stubs.
- Files: `src/components/terminal/Terminal.tsx`, `src/components/terminal/TerminalInput.tsx`, `src/components/terminal/TerminalOutput.tsx`, `src/components/terminal/TerminalPrompt.tsx`, `src/components/terminal/hooks/useTerminal.ts`, `src/components/terminal/hooks/useCommandHistory.ts`
- Impact: The page renders a completely blank screen.
- Fix approach: Implement each component. `Terminal.tsx` is the integration point — it should own the VFS instance, wire `useTerminal`, and render `TerminalOutput` + `TerminalInput` + `TerminalPrompt`.

**Type contract mismatch: `Command.execute` vs spec `CommandDefinition.execute`**
- Issue: `src/lib/terminal/commands/types.ts` defines `execute(ctx: CommandContext): void | Promise<void>`, but the specification in `Especificaciones/diseno-general.md` and `Especificaciones/parser.md` requires `execute: (args: string[], stdin: string, ctx: TerminalContext) => CommandResult`. The current signature cannot support the `CommandResult` discriminated union (`text`, `pager`, `panel`, `clear`, `error`) that the entire rendering pipeline depends on.
- Files: `src/lib/terminal/commands/types.ts`
- Impact: When commands are implemented using the current `void` signature, a full refactor of every command file will be required to add pager support, pipeline support, and `CommandResult` routing. Deferring this type fix means more churn later.
- Fix approach: Align `Command` interface with spec before implementing any command bodies. Add `stdin: string` parameter and change return type to `CommandResult`. Update `CommandContext` accordingly or replace it with `TerminalContext` from the spec.

**VFS node type mismatch: `children: VFSNode[]` vs spec `children: Record<string, VFSNode>`**
- Issue: `DirNode` in `src/lib/terminal/vfs/nodes.ts` defines `children` as an array (`VFSNode[]`). The spec in `Especificaciones/parser.md` (section 8.2) and `Especificaciones/diseno-general.md` (section 1) define it as `children: Record<string, VFSNode>`. Array lookup by name requires linear scan; the spec's map design enables O(1) lookup and is what `getNode()` in the spec iterates over with `segment in node.children`.
- Files: `src/lib/terminal/vfs/nodes.ts`
- Impact: Any implementation of `resolve()` or `ls()` written against the array type will need to be rewritten when the type is corrected to match the spec. Building on the wrong shape now multiplies future work.
- Fix approach: Change `children: VFSNode[]` to `children: Record<string, VFSNode>` now, before any VFS logic is implemented.

**`ROOT` node in `root.ts` is disconnected from `buildTree`**
- Issue: `root.ts` exports a static `ROOT` constant with `children: []`. `build-tree.ts` creates and returns its own separate `DirNode` object. Nothing wires them together.
- Files: `src/lib/terminal/vfs/root.ts`, `src/lib/terminal/vfs/build-tree.ts`
- Impact: Even after `buildTree` is implemented, the `ROOT` exported from `root.ts` will still have an empty `children` array unless the integration point is explicitly resolved.
- Fix approach: Have `buildTree` populate and return the `ROOT` singleton, or have `VFS` constructor call `buildTree` and use its return value as the tree root rather than expecting a pre-populated `ROOT`.

---

## Known Bugs

**`execute()` always prints "command not found: " (empty string)**
- Symptoms: Submitting any input in the terminal prints `command not found: ` with no command name.
- Files: `src/lib/terminal/parser/parser.ts`, `src/lib/terminal/executor.ts`
- Trigger: Any key press + Enter in the (not yet rendered) terminal input.
- Workaround: None — requires parser implementation.

**`index.astro` stylesheet `href` uses a relative path that Astro does not serve**
- Symptoms: `<link rel="stylesheet" href="../styles/theme.css" />` in `src/pages/index.astro` references a path relative to the page file. Astro does not serve `src/` as a static directory; `styles/theme.css` will 404 in production.
- Files: `src/pages/index.astro`, `src/styles/theme.css`
- Trigger: Any page load in `astro build` output.
- Workaround: Use a proper Astro `<style>` import or move `theme.css` to `public/` and use an absolute path (`/theme.css`). Preferred fix: `import "../styles/theme.css"` in the frontmatter, which lets Astro bundle it correctly.

---

## Security Considerations

**No attack surface currently** — this is a fully static site (SSG) with no backend, no server routes, no API calls, no authentication, and no user data stored. The terminal is a client-side simulation with no real filesystem access. Security risk is minimal at this stage.

**Content injection via VFS content files**
- Risk: If `build-tree.ts` reads `.md` files from `src/content/vfs/` and their content is rendered as raw HTML anywhere, malicious content in those files could cause XSS. This is only a risk if the author (or a future contributor) adds unsanitized HTML to the content files.
- Files: `src/content/vfs/**/*.md` (all content files), future `src/lib/terminal/vfs/build-tree.ts`
- Current mitigation: No rendering is implemented yet.
- Recommendations: When implementing the pager renderer, ensure Markdown is processed through a sanitizing renderer (e.g., `marked` with DOMPurify, or Astro's built-in Markdown pipeline). Never use `innerHTML` on raw file content.

---

## Performance Bottlenecks

**No performance concerns identified at current scale.** The project has ~285 lines of source code, all logic is synchronous and in-memory, and there are no network requests. `import.meta.glob` for VFS content is resolved at build time by Astro, so runtime cost is negligible.

**ASCII art in `fastfetch` may misalign on non-JetBrains Mono fallback fonts**
- Problem: The TONA banner uses Unicode block characters (█▄▀). If JetBrains Mono fails to load (slow connection, browser fallback), the fallback `monospace` stack may render those glyphs at different widths, breaking alignment.
- Files: `src/styles/theme.css`, future `fastfetch` command implementation
- Cause: Font loading is async; the CSS `@font-face` for JetBrains Mono is not yet declared.
- Improvement path: Add `font-display: block` on the JetBrains Mono declaration to prevent FOUT, or render the ASCII art only after the font is confirmed loaded (`document.fonts.ready`).

---

## Fragile Areas

**The entire `src/lib/terminal/` subsystem is scaffolding only**
- Files: All files under `src/lib/terminal/`
- Why fragile: Every module is a skeleton. Nothing calls anything with real data. The dependency chain (lexer → parser → executor → command → VFS) must be implemented in strict bottom-up order or intermediate tests will be meaningless.
- Safe modification: Implement and test one layer at a time, starting with the lexer, then the parser, then VFS node resolution, then individual commands. Do not wire the full chain until each layer has passing tests.
- Test coverage: Zero — Vitest is not installed and no test files exist anywhere in the project.

**`_traps/` directory is empty — VFS tree will silently omit easter eggs**
- Files: `src/content/vfs/home/_traps/` (empty directory)
- Why fragile: When `buildTree` is implemented, it will walk the filesystem. If `_traps/` is empty, no trap nodes will be added to the tree. There is no test or assertion that the 5 specified trap paths exist.
- Safe modification: Populate the `_traps/` subtree with the exact directory and file names from `Especificaciones/vfs.md` before implementing `buildTree`. The tree structure must match the specification exactly or the easter egg paths will 404 silently.

---

## Scaling Limits

**No scaling concerns** — static site deployed to S3 + CloudFront (specified in `CLAUDE.md`). Content is baked at build time. No server to scale.

---

## Dependencies at Risk

**`@astrojs/react` integration is missing**
- Risk: The project uses `.tsx` files with `<Terminal client:load />` syntax, which requires the `@astrojs/react` Astro integration and the `react`/`react-dom` packages. Neither `@astrojs/react` nor `react` appears in `package.json` dependencies, and `astro.config.mjs` has no `integrations: []` array. The build will fail when attempting to process `.tsx` components.
- Impact: `astro build` and `astro dev` will error on the first `.tsx` import.
- Migration plan: Run `npx astro add react` which installs `@astrojs/react`, `react`, `react-dom` and patches `astro.config.mjs` automatically. This is a required step before any React component work begins.

---

## Missing Critical Features

**Test infrastructure absent**
- Problem: `CLAUDE.md` mandates Vitest and co-located test files. No `vitest` package is installed, no `vitest.config.*` exists, no `test` script exists in `package.json`, and no `*.test.ts` files exist anywhere. The project convention explicitly states "ninguna implementación se considera terminada sin sus pruebas."
- Blocks: Cannot verify any implementation is correct. Parser logic (pure functions) is the highest-priority target for tests since it has zero UI dependencies.

**Command registration never happens**
- Problem: `registry.ts` exports `register()` but it is never called anywhere. There is no initialization file or entry point that imports commands and registers them.
- Blocks: Even after all command stubs are implemented, typing any command name will return "command not found" because the registry `Map` is always empty at runtime.
- Fix: Create an initialization module (e.g., `src/lib/terminal/commands/init.ts`) that imports each command and calls `register()`, then call it once during app startup from `Terminal.tsx` or `useTerminal`.

**Missing viewport `<meta>` tag**
- Problem: `src/pages/index.astro` is missing `<meta name="viewport" content="width=device-width, initial-scale=1" />`. The spec explicitly targets mobile UX (chips bar, `100dvh`, safe-area). Without this tag, mobile browsers will render the page at desktop width.
- Files: `src/pages/index.astro`

**Tokyo Night palette not applied**
- Problem: `theme.css` defines `--color-fg: #00ff00` (classic green-on-black CRT style). The spec in `Especificaciones/diseno-general.md` (section "Estética visual") mandates the **Tokyo Night** palette (dark blue/purple background, colored accents). The CSS variables are marked "TBD" in a comment, confirming this is pending.
- Files: `src/styles/theme.css`

---

## Test Coverage Gaps

**Parser (lexer + parser): zero coverage**
- What's not tested: Tokenization of all token kinds (`WORD`, `PIPE`, `REDIRECT_OUT`, `REDIRECT_APPEND`, `EOF`), quoted string handling, empty input, unclosed quotes, `>>` vs `>` disambiguation, and AST construction.
- Files: `src/lib/terminal/parser/lexer.ts`, `src/lib/terminal/parser/parser.ts`
- Risk: The parser is pure logic with no UI dependency — bugs here will propagate silently through every command invocation with no visible failure path until the full chain is wired.
- Priority: High — implement tests here first before implementing the lexer body.

**VFS resolution logic: zero coverage**
- What's not tested: `resolvePath` with absolute vs relative paths, `..` traversal, `getNode` lookup, `ls` with hidden files and `-a` flag, `cd` blocked at locked root, `cat` on binary nodes.
- Files: `src/lib/terminal/vfs/vfs.ts`, `src/lib/terminal/vfs/build-tree.ts`
- Risk: Silent wrong behavior on path traversal edge cases (e.g., `cd ../../..` from `/home/tonatiuham` should still land at `/home`, not above it).
- Priority: High.

**Command execution: zero coverage**
- What's not tested: Any command behavior, error messages, output format, or integration with VFS.
- Files: `src/lib/terminal/commands/core/*.ts`, `src/lib/terminal/commands/fun/*.ts`
- Risk: All correctness relies on manual testing once the UI is rendered.
- Priority: Medium (depends on parser and VFS being implemented and tested first).

---

*Concerns audit: 2026-07-15*
