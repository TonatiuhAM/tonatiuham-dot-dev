<!-- refreshed: 2026-07-15 -->
# Architecture

**Analysis Date:** 2026-07-15

## System Overview

```text
┌─────────────────────────────────────────────────────────────┐
│                    Astro SSG Page Layer                      │
│              `src/pages/index.astro`                         │
│          <Terminal client:load /> (React island)             │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                   React UI Layer                             │
├──────────────────┬──────────────────┬───────────────────────┤
│  Terminal.tsx    │ TerminalOutput   │ TerminalInput.tsx     │
│  (root shell)    │  .tsx (display)  │ (controlled input)    │
│ `src/components/ │ `src/components/ │ `src/components/      │
│  terminal/`      │  terminal/`      │  terminal/`           │
└────────┬─────────┴────────┬─────────┴──────────────────────┘
         │                  │
         ▼                  ▼
┌─────────────────────────────────────────────────────────────┐
│                  React Hooks Bridge                          │
│  useTerminal.ts · useCommandHistory.ts · useKeyboardShortcuts│
│  `src/components/terminal/hooks/`                            │
└─────────────────────────┬───────────────────────────────────┘
                          │  calls execute()
                          ▼
┌─────────────────────────────────────────────────────────────┐
│              Terminal Engine (Pure TypeScript)               │
├──────────────────┬──────────────────┬───────────────────────┤
│   Parser         │   Command        │   VFS                 │
│   lexer.ts       │   registry.ts    │   vfs.ts              │
│   parser.ts      │   executor.ts    │   build-tree.ts       │
│   types.ts       │   core/ fun/     │   nodes.ts root.ts    │
│ `src/lib/        │ `src/lib/        │ `src/lib/             │
│  terminal/parser`│  terminal/       │  terminal/vfs/`       │
│                  │  commands/`      │                        │
└────────┬─────────┴────────┬─────────┴──────────┬────────────┘
         │                  │                     │
         ▼                  ▼                     ▼
┌─────────────────────────────────────────────────────────────┐
│          Content Layer — Astro Content Collections           │
│  `src/content/vfs/` (Markdown mirror of the VFS tree)       │
│  Built via import.meta.glob at Astro build time              │
└─────────────────────────────────────────────────────────────┘
```

## Component Responsibilities

| Component | Responsibility | File |
|-----------|----------------|------|
| `index.astro` | SSG page shell; mounts Terminal as React island | `src/pages/index.astro` |
| `Terminal` | Root React component; owns VFS instance, composes Output + Input | `src/components/terminal/Terminal.tsx` |
| `TerminalOutput` | Renders scrollable buffer of past output lines | `src/components/terminal/TerminalOutput.tsx` |
| `TerminalInput` | Controlled input; forwards Enter to executor | `src/components/terminal/TerminalInput.tsx` |
| `TerminalPrompt` | Renders two-line prompt (`user@host:cwd` + `❯`) | `src/components/terminal/TerminalPrompt.tsx` |
| `useTerminal` | Central hook: owns `outputLines`, calls `execute()`, exposes `submit`/`clear` | `src/components/terminal/hooks/useTerminal.ts` |
| `useCommandHistory` | Tracks submitted commands; Arrow-Up/Down navigation | `src/components/terminal/hooks/useCommandHistory.ts` |
| `useKeyboardShortcuts` | Binds global shortcuts (Ctrl+L=clear, Ctrl+C=cancel) | `src/components/terminal/hooks/useKeyboardShortcuts.ts` |
| `execute` | Ties parser + registry: parse → look up → run command | `src/lib/terminal/executor.ts` |
| `tokenize` | Breaks raw input into flat `Token[]` list | `src/lib/terminal/parser/lexer.ts` |
| `parse` | Converts token list into `ParsedCommand` (AST) | `src/lib/terminal/parser/parser.ts` |
| `VFS` | Single public API for filesystem ops: `resolve`, `ls`, `cd`, `cat` | `src/lib/terminal/vfs/vfs.ts` |
| `buildTree` | Reads `src/content/vfs/**` via `import.meta.glob`; returns root `DirNode` | `src/lib/terminal/vfs/build-tree.ts` |
| `ROOT` | Locked root `/` node; populated at build time | `src/lib/terminal/vfs/root.ts` |
| Command registry | `Map<string, Command>`; exposes `register`, `getCommand`, `getAllCommands` | `src/lib/terminal/commands/registry.ts` |
| Core commands | `ls`, `cd`, `cat`, `clear`, `help`, `whoami` | `src/lib/terminal/commands/core/` |
| Fun commands | `cmatrix`, `tetris` (panel-mode easter eggs) | `src/lib/terminal/commands/fun/` |
| VFS content | Markdown files that become VFS file nodes at build time | `src/content/vfs/` |

## Pattern Overview

**Overall:** Island Architecture + Kernel/UI Separation

**Key Characteristics:**
- Astro SSG generates static HTML; the entire interactive terminal is a single React island hydrated with `client:load`.
- The terminal engine (`src/lib/terminal/`) is **pure TypeScript with zero React imports** — it is the "kernel". This allows isolated unit testing without mounting any UI.
- React (`src/components/terminal/`) is the "display layer" only; all business logic lives in the kernel, consumed via hooks.
- The VFS content tree is defined once as Markdown files on disk (`src/content/vfs/`) and read at Astro build time via `import.meta.glob`; there is no second representation to keep in sync.
- The command registry is an additive Map: adding a command never modifies the parser or executor — only a new file + `register()` call.

## Layers

**Astro Page Layer:**
- Purpose: SSG shell; provides the HTML document and mounts the React island
- Location: `src/pages/`
- Contains: `.astro` page files
- Depends on: React component `Terminal`
- Used by: Browser (final rendered output)

**React UI Layer:**
- Purpose: Render terminal chrome (output buffer, input field, prompt); manage user interaction events
- Location: `src/components/terminal/`
- Contains: `.tsx` components + `hooks/` directory
- Depends on: `useTerminal` hook, `executor.ts` (indirectly through the hook)
- Used by: Astro page layer via `<Terminal client:load />`

**Hooks Bridge Layer:**
- Purpose: Connect React state to the pure-TypeScript engine; own `outputLines`, `cwd`, history state
- Location: `src/components/terminal/hooks/`
- Contains: `useTerminal.ts`, `useCommandHistory.ts`, `useKeyboardShortcuts.ts`
- Depends on: `executor.ts`, `VFS`
- Used by: React UI components

**Terminal Engine (Kernel):**
- Purpose: Parse input, look up and run commands, manage virtual filesystem — with zero UI dependency
- Location: `src/lib/terminal/`
- Contains: `parser/`, `commands/`, `vfs/`, `executor.ts`
- Depends on: `src/content/vfs/` (at build time, via `buildTree`)
- Used by: `useTerminal` hook

**Content Layer:**
- Purpose: Source of truth for VFS file content, authored as plain Markdown
- Location: `src/content/vfs/`
- Contains: `.md` files whose disk paths mirror VFS paths 1:1
- Depends on: nothing (static files)
- Used by: `buildTree` at Astro build time

## Data Flow

### Primary Request Path (user types a command and presses Enter)

1. User keystroke captured by `TerminalInput` (`src/components/terminal/TerminalInput.tsx`)
2. Enter key calls `submit(input)` from `useTerminal` (`src/components/terminal/hooks/useTerminal.ts`)
3. `useTerminal` calls `execute(input, opts)` from the kernel (`src/lib/terminal/executor.ts`)
4. `execute` calls `parse(input)` → `tokenize(input)` in lexer (`src/lib/terminal/parser/lexer.ts`) → parse step (`src/lib/terminal/parser/parser.ts`) → returns `ParsedCommand`
5. `execute` calls `getCommand(parsed.name)` against the registry (`src/lib/terminal/commands/registry.ts`)
6. If found, calls `command.execute(ctx)` with `args`, `flags`, `vfs`, `print`, `clear`
7. Command calls `ctx.vfs` methods (`src/lib/terminal/vfs/vfs.ts`) if filesystem access is needed
8. Command calls `ctx.print(line)` to append output; `print` is the `useTerminal` state setter
9. New `outputLines` triggers React re-render; `TerminalOutput` displays the updated buffer

### VFS Tree Initialization (build time)

1. Astro runs `buildTree()` (`src/lib/terminal/vfs/build-tree.ts`)
2. `import.meta.glob("../../content/vfs/**/*.md")` collects all Markdown files
3. Each file's disk path under `src/content/vfs/` maps directly to a VFS path segment
4. `DirNode` / `FileNode` tree is assembled and returned
5. `VFS` class is constructed with that root, `initialCwd = "/home/tonatiuham"` (`src/lib/terminal/vfs/vfs.ts`)
6. `VFS` instance is passed as `opts.vfs` into `execute` for every command invocation

### Parser Pipeline (input string → CommandResult)

1. `tokenize(input)` → `Token[]` (words, pipes, redirects, EOF) (`src/lib/terminal/parser/lexer.ts`)
2. `parse(tokens)` → `ParsedCommand` / `Pipeline` AST (`src/lib/terminal/parser/parser.ts`)
3. `executor.ts` walks the pipeline; for each stage passes `(args, stdin, ctx)` → `CommandResult`
4. `CommandResult` kind determines renderer action: `text` → append lines, `pager` → open overlay, `panel` → open split panel, `clear` → reset buffer, `error` → print error message

**State Management:**
- All terminal state (`outputLines`, `cwd`, `historyIndex`, `activePanel`, `pagerOpen`) lives in React hooks inside `useTerminal`
- The `VFS` object (with `readonlyRoot` built at Astro build time and a mutable `overlay` for in-session writes) is instantiated once per session inside `Terminal.tsx`
- No global stores, no Context API usage detected — state flows through props and hook return values

## Key Abstractions

**`Command` interface:**
- Purpose: Contract every command must satisfy; decouples commands from the executor
- Location: `src/lib/terminal/commands/types.ts`
- Pattern: `{ name: string; description: string; execute(ctx: CommandContext): void | Promise<void> }`
- `CommandContext` carries `args`, `flags`, `vfs`, `print`, `clear` — everything a command needs

**`VFSNode` union type:**
- Purpose: Typed representation of every node in the virtual filesystem
- Location: `src/lib/terminal/vfs/nodes.ts`
- Pattern: `DirNode | FileNode | ExecutableNode | BinaryNode` — discriminated union on `type` field
- `locked` flag on `DirNode` enforces root restriction without parser involvement
- `ExecutableNode.commandName` points to registry key — VFS never holds executable behavior

**`ParsedCommand` / `Pipeline` AST:**
- Purpose: Intermediate representation between raw input and execution — agnostic of VFS and registry
- Location: `src/lib/terminal/parser/types.ts`
- Pattern: `{ name: string; args: string[]; flags: Record<string, string | boolean> }`; full pipeline as `{ commands: ParsedCommand[] }`

**`CommandResult` discriminated union:**
- Purpose: Typed return value from every command; drives the renderer without coupling commands to React
- Location: `Especificaciones/diseno-general.md` (spec); implemented in `src/lib/terminal/commands/types.ts`
- Pattern: `{ kind: 'text' | 'pager' | 'panel' | 'clear' | 'error'; ... }`

**`VFS` class:**
- Purpose: Single public API for all filesystem operations; hides tree traversal details
- Location: `src/lib/terminal/vfs/vfs.ts`
- Exposes: `cwd` (getter), `resolve(path)`, `ls(path?)`, `cd(path)`, `cat(path)`
- In full implementation: two-layer read (`overlay` checked before `readonlyRoot`)

## Entry Points

**Astro Page:**
- Location: `src/pages/index.astro`
- Triggers: Browser requests `/`
- Responsibilities: Renders HTML shell; hydrates `Terminal` component via `client:load`

**Terminal React Island:**
- Location: `src/components/terminal/Terminal.tsx`
- Triggers: Astro hydration directive (`client:load`)
- Responsibilities: Creates VFS instance, composes all sub-components, provides `submit`/`clear` interface via `useTerminal`

**`execute` function:**
- Location: `src/lib/terminal/executor.ts`
- Triggers: Called from `useTerminal.submit()` on every Enter keypress
- Responsibilities: Orchestrates parse → registry lookup → command execution pipeline

**`buildTree` function:**
- Location: `src/lib/terminal/vfs/build-tree.ts`
- Triggers: Called once at Astro build time (or on first VFS instantiation)
- Responsibilities: Reads `src/content/vfs/**/*.md` and constructs the immutable `DirNode` tree

## Architectural Constraints

- **Threading:** Single-threaded browser event loop. Commands are `void | Promise<void>` — async commands are supported but the VFS is not concurrent-safe by design.
- **Global state:** The command `registry` (`src/lib/terminal/commands/registry.ts`) is a module-level `Map` singleton. It is populated once at startup via `register()` calls from each command file. No other module-level mutable state is present.
- **Circular imports:** No circular dependencies detected. Dependency direction is strictly: `components/ → hooks/ → executor → parser + commands + vfs`. Content layer (`src/content/vfs/`) has no TypeScript imports.
- **Kernel purity:** `src/lib/terminal/` must never import from `react` or any component. This is an enforced architecture rule (see `CLAUDE.md` and `Especificaciones/estructura.md`).
- **Content mirror:** The directory structure of `src/content/vfs/` is the VFS tree. Any change to that directory structure changes what `ls`/`cd`/`cat` expose to the user. There is no separate "tree config" file.

## Anti-Patterns

### Putting business logic in React components

**What happens:** Commands, VFS traversal, or parsing logic is placed inside `.tsx` files or hooks.
**Why it's wrong:** It makes the engine untestable without a DOM, and mixes rendering concerns with filesystem/command semantics.
**Do this instead:** All command logic goes in `src/lib/terminal/commands/`, VFS logic in `src/lib/terminal/vfs/`. Hooks in `src/components/terminal/hooks/` only wire state to the engine.

### Hardcoding file content in TypeScript

**What happens:** A command's response text is written as a string literal inside a `.ts` file rather than read from the VFS.
**Why it's wrong:** Creates a second source of truth diverging from `src/content/vfs/`, and breaks the "everything is a file" design principle.
**Do this instead:** Author content as `.md` files under `src/content/vfs/`, then read them via `vfs.cat()` at runtime.

### Giving VFS nodes executable behavior

**What happens:** An `ExecutableNode` contains a function or embedded logic.
**Why it's wrong:** Breaks the separation that lets the VFS be tested as a pure data structure; the registry would not be the sole source of command behavior.
**Do this instead:** `ExecutableNode.commandName` is a string key into the registry (`src/lib/terminal/commands/registry.ts`). The node carries only the reference; all behavior lives in the corresponding command file.

### Mutating the build-time VFS tree at runtime

**What happens:** A command directly mutates the `DirNode` tree returned by `buildTree`.
**Why it's wrong:** `readonlyRoot` is shared across the session and changes would persist across command executions in unexpected ways.
**Do this instead:** Write to the `overlay` layer in `TerminalContext` — see `Especificaciones/parser.md` section 8.4. The overlay is a separate `useState`-managed `VFSDir`; reads fall back to `readonlyRoot` if a node is not in the overlay.

## Error Handling

**Strategy:** Commands return typed `CommandResult` values — no exceptions thrown to the caller. Errors are data.

**Patterns:**
- `{ kind: 'error'; message: string }` is the standard error result from any command
- `vfs.cd()` and `vfs.cat()` return `{ ok: boolean; error?: string }` — callers check `ok` before using the result
- Unknown command: executor emits `"command not found: <name>"` via `opts.print()` without throwing
- Parser errors (unclosed quote, pipe syntax): surfaced as an error `CommandResult`, not exceptions

## Cross-Cutting Concerns

**Logging:** No logging framework detected. `console.*` calls are expected to be used for development only and should not appear in production command output.
**Validation:** Input validation is the parser's job (lexer + parser stages). VFS path validation is done inside `VFS` methods. Commands do not duplicate validation already handled upstream.
**Authentication:** Not applicable — this is a client-side static portfolio with no auth layer.
**Theming:** Defined in `src/styles/theme.css` via CSS custom properties (`--color-bg`, `--color-fg`, `--font-mono`, etc.). Target palette is Tokyo Night; font is JetBrains Mono. Theme config type is described in `Especificaciones/diseno-general.md` section "Tema visual".

---

*Architecture analysis: 2026-07-15*
