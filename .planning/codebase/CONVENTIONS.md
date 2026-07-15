# Coding Conventions

**Analysis Date:** 2026-07-15

## Naming Patterns

**Files:**
- React components: `PascalCase.tsx` — e.g., `Terminal.tsx`, `TerminalInput.tsx`, `TerminalOutput.tsx`, `TerminalPrompt.tsx`
- Astro pages/layouts: `kebab-case.astro` — e.g., `index.astro`
- Pure TypeScript utilities and modules: `camelCase.ts` — e.g., `executor.ts`, `build-tree.ts`
- File name = primary responsibility it contains. Avoid generic names like `utils.ts`; prefer `parseCommand.ts`, `tokenizeInput.ts`

**Functions:**
- camelCase for all functions and hooks: `tokenize`, `parse`, `execute`, `buildTree`, `getCommand`, `getAllCommands`, `useTerminal`, `useCommandHistory`, `useKeyboardShortcuts`
- Hook files and hook exports use `use` prefix: `useTerminal.ts` → `export function useTerminal()`

**Variables:**
- camelCase for local variables and parameters
- Constants: `SCREAMING_SNAKE_CASE` — e.g., `ROOT` in `src/lib/terminal/vfs/root.ts`
- Unused parameters prefixed with `_` to satisfy strict TypeScript: `_input`, `_ctx`, `_path`, `_cmd`

**Types and Interfaces:**
- PascalCase, no `I`/`T` prefix — choose one style and stay consistent within a file
- `interface` for object shapes with behavior contracts: `Command`, `CommandContext`, `ExecutorOptions`, `VFS`
- `type` for unions and primitive aliases: `TokenKind`, `NodeType`, `VFSNode`, `ParsedCommand`
- Union type members use string literal values in lowercase: `"word" | "pipe" | "redirect" | "eof"`, `"dir" | "file" | "executable" | "binary"`

**Directories:**
- kebab-case: `terminal/`, `commands/`, `core/`, `fun/`, `build-tree.ts`

## Code Style

**TypeScript:**
- Strict mode (`"extends": "astro/tsconfigs/strict"` in `tsconfig.json`)
- No `any` without a comment explaining why
- Prefer pure functions; avoid hidden side effects — especially in parser and VFS layers
- One file = one clear responsibility; do not mix parsing logic with rendering logic

**Formatting:**
- No explicit Prettier or ESLint config detected — project relies on TypeScript strict mode and manual discipline
- `// @ts-check` used in `astro.config.mjs` for non-TypeScript config files

**Exports:**
- Named exports for functions and constants: `export function tokenize()`, `export const ls: Command`, `export const ROOT: DirNode`
- Default exports for React components only: `export default function Terminal()`, `export default function TerminalInput()`

## Import Organization

**Order (inferred from existing files):**
1. `type` imports from local modules first: `import type { Token } from "./types"`
2. Value imports from local modules: `import { tokenize } from "./lexer"`
3. No external library imports in `src/lib/` (pure TypeScript, zero React dependencies in the terminal engine)

**Path Aliases:**
- None detected; all imports use relative paths (`./types`, `../vfs/vfs`, `../../content/vfs`)

**Key rule:** `src/lib/terminal/` must never import from React. The terminal engine (parser, VFS, commands, executor) is pure TypeScript — testable without mounting any UI component.

## Error Handling

**Patterns:**
- Result-object pattern for VFS operations — return `{ ok: boolean; error?: string }` or `{ ok: boolean; content?: string; error?: string }` rather than throwing: `vfs.cd()` returns `{ ok: false, error: "not implemented" }`, `vfs.cat()` returns `{ ok: false, error: "not implemented" }`
- Command-not-found errors: produce a `CommandResult` of `{ kind: 'error', message: string }` — never throw from command execution
- Executor layer handles "command not found" by calling `opts.print(...)` directly: `opts.print(\`command not found: ${parsed.name}\`)`
- Lexer errors (unclosed quotes): do not throw — silently flush the buffer as a regular WORD token, letting execution fail naturally downstream
- Parser syntax errors (e.g., redirect in non-final pipeline position, consecutive pipes): produce explicit error messages rather than silently ignoring

## Logging

**Framework:** None — no logging library present.

**Patterns:**
- Terminal output goes through the `print: (line: string) => void` callback in `CommandContext` — the command calls `ctx.print(...)`, never `console.log`
- No debug logging observed in source files

## Comments

**When to Comment:**
- Comments explain the *why* of a decision, not the *what* (the code already says what it does)
- Module-level single-line comments describe the file's responsibility: `// Breaks raw input strings into a flat token list`, `// VFS class: the only public API for filesystem operations`, `// Central command registry — import and register each command here`
- Inline comments for non-obvious design decisions: `// populated at build time by build-tree.ts`, `// Points to a key in the command registry — no behavior lives here`

**JSDoc/TSDoc:**
- Not used. Inline type annotations carry the documentation weight.

## Function Design

**Size:** One function = one clear responsibility. Parser module has `tokenize` (lexer) and `parse` (parser) as separate functions in separate files.

**Parameters:**
- Prefer options objects for multi-parameter functions: `ExecutorOptions`, `CommandContext`
- Mark unused required parameters with `_` prefix: `execute(_ctx)`, `resolve(_path: string)`

**Return Values:**
- VFS operations: discriminated result objects `{ ok: boolean; ... }` rather than exceptions
- Commands: `void | Promise<void>` — side effects via `ctx.print()` and `ctx.clear()`
- Registry lookups: `Command | undefined` — callers must handle the undefined case

## Module Design

**Layer separation (enforced):**
- `src/lib/terminal/` — pure TypeScript, no React. This is the "kernel."
- `src/components/terminal/` — React island. Hooks consume the kernel; no business logic lives here.
- `src/content/vfs/` — Markdown content only. No TypeScript.

**Barrel Files:** Not used. Each module is imported directly by file path.

**Command registration pattern:**
```typescript
// Each command: one file, one named export of type Command
export const ls: Command = {
  name: "ls",
  description: "List directory contents",
  execute(_ctx) {},
};

// registry.ts: register() / getCommand() / getAllCommands()
const registry = new Map<string, Command>();
```

**New dependency rule:** Do not introduce new npm dependencies without explicit approval. The project intentionally minimizes its dependency surface. Current production deps: `astro`, `@astrojs/check`, `typescript` only.

---

*Convention analysis: 2026-07-15*
