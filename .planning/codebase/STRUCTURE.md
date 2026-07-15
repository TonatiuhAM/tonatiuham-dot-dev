# Codebase Structure

**Analysis Date:** 2026-07-15

## Directory Layout

```
tonatiuham-dot-dev/
├── src/
│   ├── components/
│   │   └── terminal/           # React island UI components
│   │       ├── Terminal.tsx        # Root shell component
│   │       ├── TerminalOutput.tsx  # Scrollable output buffer
│   │       ├── TerminalInput.tsx   # Controlled input field
│   │       ├── TerminalPrompt.tsx  # Prompt prefix renderer
│   │       └── hooks/
│   │           ├── useTerminal.ts          # Central hook (state + executor bridge)
│   │           ├── useCommandHistory.ts    # Arrow-Up/Down history navigation
│   │           └── useKeyboardShortcuts.ts # Global shortcut bindings
│   ├── lib/
│   │   └── terminal/           # Terminal engine — pure TypeScript, no React
│   │       ├── executor.ts         # Parse → registry → execute orchestrator
│   │       ├── parser/
│   │       │   ├── lexer.ts        # Raw string → Token[]
│   │       │   ├── parser.ts       # Token[] → ParsedCommand AST
│   │       │   └── types.ts        # Token, ParsedCommand, Pipeline types
│   │       ├── vfs/
│   │       │   ├── vfs.ts          # VFS class: resolve/ls/cd/cat public API
│   │       │   ├── nodes.ts        # DirNode, FileNode, ExecutableNode, BinaryNode
│   │       │   ├── build-tree.ts   # import.meta.glob → DirNode tree (build time)
│   │       │   └── root.ts         # Locked "/" root node
│   │       └── commands/
│   │           ├── registry.ts     # Map<string, Command> + register/getCommand
│   │           ├── types.ts        # Command interface, CommandContext
│   │           ├── core/           # ls, cd, cat, clear, help, whoami
│   │           │   ├── cat.ts
│   │           │   ├── cd.ts
│   │           │   ├── clear.ts
│   │           │   ├── help.ts
│   │           │   ├── ls.ts
│   │           │   └── whoami.ts
│   │           └── fun/            # cmatrix, tetris (panel easter eggs)
│   │               ├── cmatrix.ts
│   │               └── tetris.ts
│   ├── content/
│   │   └── vfs/                # Markdown mirror of the VFS tree (1:1 path map)
│   │       └── home/
│   │           ├── _traps/         # Easter egg nodes (placeholder)
│   │           └── tonatiuham/     # User home — initial cwd
│   │               ├── README.md
│   │               ├── personal/
│   │               │   ├── about.md
│   │               │   └── music.md
│   │               ├── development/
│   │               │   ├── dotfiles.md
│   │               │   ├── homelab.md
│   │               │   ├── portafolio.md
│   │               │   └── taqueria-pdv.md
│   │               └── profession/
│   │                   ├── contact.md
│   │                   ├── cv.md
│   │                   └── cv_actualizado.pdf
│   ├── pages/
│   │   └── index.astro         # Single page — mounts <Terminal client:load />
│   ├── styles/
│   │   └── theme.css           # CSS custom properties (Tokyo Night palette, JetBrains Mono)
│   └── env.d.ts                # Astro type reference
├── Especificaciones/            # Design specs (consulted before touching engine code)
│   ├── diseno-general.md       # Commands, UX, visual design, data structures
│   ├── estructura.md           # Folder structure + VFS tree rules
│   ├── parser.md               # Lexer/parser/executor full specification
│   └── vfs.md                  # VFS rules, node types, navigation constraints
├── .claude/
│   └── rules/                  # Auto-loaded Claude rules per directory
│       ├── diseno-general.md   # → Especificaciones/diseno-general.md
│       ├── estructura.md       # → Especificaciones/estructura.md
│       ├── parser.md           # → Especificaciones/parser.md
│       └── vfs.md              # → Especificaciones/vfs.md
├── .planning/
│   └── codebase/               # GSD codebase map documents
├── .astro/                     # Astro generated types (do not edit)
│   └── collections/
├── public/                     # Static assets served at root
├── astro.config.mjs            # Astro project configuration
├── package.json                # Dependencies and scripts
├── tsconfig.json               # TypeScript strict config
└── CLAUDE.md                   # Project conventions and quick-map for Claude
```

## Directory Purposes

**`src/components/terminal/`:**
- Purpose: All React UI for the fake terminal
- Contains: `.tsx` component files + `hooks/` subdirectory
- Key files: `Terminal.tsx` (root shell), `hooks/useTerminal.ts` (state owner)
- Rule: No business logic here. Components render; hooks wire state to the engine.

**`src/lib/terminal/`:**
- Purpose: Terminal engine — pure TypeScript kernel with no React dependency
- Contains: Parser, VFS, command registry, executor
- Key files: `executor.ts` (orchestrator), `vfs/vfs.ts` (public filesystem API), `commands/registry.ts` (command Map)
- Rule: Never import from `react` or any component. Testable in isolation with Vitest.

**`src/lib/terminal/parser/`:**
- Purpose: Convert raw user input into a typed AST
- Contains: `lexer.ts` (tokenizer), `parser.ts` (AST builder), `types.ts` (shared types)
- Rule: No VFS or registry knowledge. Output is `ParsedCommand` / `Pipeline` only.

**`src/lib/terminal/vfs/`:**
- Purpose: In-memory virtual filesystem; tree traversal and path resolution
- Contains: `vfs.ts` (class), `nodes.ts` (types), `build-tree.ts` (tree builder), `root.ts` (locked root)
- Rule: No command behavior in VFS nodes. `ExecutableNode.commandName` is a registry key, not behavior.

**`src/lib/terminal/commands/`:**
- Purpose: Command implementations and registry
- Contains: `registry.ts`, `types.ts`, and `core/` / `fun/` subdirectories
- Rule: Adding a new command = new file in `core/` or `fun/` + one `register()` call in the startup path. Never modifies parser or executor.

**`src/content/vfs/`:**
- Purpose: Source of truth for VFS file content, authored as Markdown
- Contains: `.md` files whose path under `src/content/vfs/` exactly mirrors the VFS path the user sees
- Rule: Disk path = VFS path. Do not create files here without a matching VFS tree entry.

**`Especificaciones/`:**
- Purpose: Authoritative design specs. Must be consulted before modifying parser, VFS, commands, or general structure.
- Contains: Four Markdown spec documents
- Rule: If behavior is not defined here, ask before inventing it. See `CLAUDE.md` "Flujo de trabajo".

**`public/`:**
- Purpose: Static assets served at the site root (favicon, fonts, images, downloadable files)
- Generated: No
- Committed: Yes

**`.astro/`:**
- Purpose: Astro-generated TypeScript types and collection metadata
- Generated: Yes (by `astro dev` / `astro build`)
- Committed: No (in `.gitignore`)

## Key File Locations

**Entry Points:**
- `src/pages/index.astro`: Only Astro page; mounts React terminal island
- `src/components/terminal/Terminal.tsx`: React island root; VFS owner
- `src/lib/terminal/executor.ts`: Engine entry point for every command invocation

**Configuration:**
- `astro.config.mjs`: Astro project config (currently minimal — no integrations configured)
- `tsconfig.json`: TypeScript strict mode config
- `src/styles/theme.css`: CSS variables for all terminal colors and fonts
- `CLAUDE.md`: Project conventions, naming rules, quick directory map

**Core Logic:**
- `src/lib/terminal/parser/lexer.ts`: Tokenizer
- `src/lib/terminal/parser/parser.ts`: AST builder
- `src/lib/terminal/vfs/vfs.ts`: VFS class (resolve, ls, cd, cat)
- `src/lib/terminal/vfs/nodes.ts`: VFSNode discriminated union type definitions
- `src/lib/terminal/vfs/build-tree.ts`: Converts `src/content/vfs/` into the VFS tree at build time
- `src/lib/terminal/commands/registry.ts`: Central command Map
- `src/lib/terminal/commands/types.ts`: `Command` and `CommandContext` interfaces

**Testing:**
- Co-located alongside implementation files (e.g., `lexer.ts` → `lexer.test.ts` in the same directory)
- No separate `tests/` or `__tests__/` directory

## Naming Conventions

**Files:**
- React components: `PascalCase.tsx` — e.g., `Terminal.tsx`, `TerminalInput.tsx`
- Astro pages/layouts: `kebab-case.astro` — e.g., `index.astro`
- Pure TypeScript utilities and engine modules: `camelCase.ts` — e.g., `executor.ts`, `build-tree.ts`
- Test files: co-located, same name + `.test.ts` suffix — e.g., `lexer.test.ts`
- Content/VFS files: lowercase with hyphens (mirrors a real Unix filename)

**Directories:**
- All directory names use `kebab-case`
- Exception: React hook files are in `hooks/` (lowercase, no prefix)

**Types and interfaces:**
- `PascalCase` for all `interface` and `type` alias names — e.g., `DirNode`, `ParsedCommand`, `CommandContext`
- No `I` prefix on interfaces; no `T` prefix on types. Pick one style per block and be consistent.

**Functions and variables:**
- `camelCase` for all functions, variables, and hook names — e.g., `buildTree`, `useTerminal`, `getCommand`

**Constants:**
- `SCREAMING_SNAKE_CASE` — e.g., `ROOT`

**File naming principle:** filename = primary responsibility. Avoid generic names like `utils.ts`. Use `build-tree.ts`, `lexer.ts`, `registry.ts` instead.

## Where to Add New Code

**New Level 1 command (simple output):**
- Implementation: `src/lib/terminal/commands/core/<command-name>.ts` — export a `Command` object
- Registration: Call `register(commandName)` in the startup/bootstrap path (once the bootstrap module exists)
- Test: `src/lib/terminal/commands/core/<command-name>.test.ts` (co-located)

**New Level 2 command (pager-style):**
- Same location as Level 1: `src/lib/terminal/commands/core/<command-name>.ts`
- Return `{ kind: 'pager'; content: string; filename: string; rendered: true }` from `execute`
- Content source: add corresponding `.md` file to `src/content/vfs/` at the appropriate path

**New fun/easter egg command:**
- Implementation: `src/lib/terminal/commands/fun/<command-name>.ts`
- If it needs a VFS node (e.g., decorative executable like `cmatrix`/`tetris`): add `ExecutableNode` to the tree in `src/content/vfs/home/` (or directly in `build-tree.ts` for non-file nodes)

**New VFS content (new "file" the user can read):**
- Add `.md` file to `src/content/vfs/home/tonatiuham/<category>/` using the exact path you want the user to see
- No code changes needed if `build-tree.ts` already glob-imports from that directory

**New React component:**
- Location: `src/components/terminal/<ComponentName>.tsx`
- Use `PascalCase` filename

**New React hook:**
- Location: `src/components/terminal/hooks/use<HookName>.ts`
- Must not import from `src/lib/` in a way that introduces React dependencies into the engine

**New parser type:**
- Location: `src/lib/terminal/parser/types.ts` (add to the existing types file)

**Shared TypeScript types (not parser-specific):**
- If VFS types: `src/lib/terminal/vfs/nodes.ts`
- If command types: `src/lib/terminal/commands/types.ts`
- No generic `types.ts` at the repo root or `src/` level

**Static assets (images, fonts, downloadable files):**
- Location: `public/`

## Special Directories

**`.astro/`:**
- Purpose: Auto-generated Astro type declarations and collection schemas
- Generated: Yes — recreated on every `astro dev` / `astro build`
- Committed: No

**`.planning/codebase/`:**
- Purpose: GSD codebase map documents (consumed by plan-phase and execute-phase)
- Generated: Yes — by `/gsd:map-codebase`
- Committed: Yes

**`Especificaciones/`:**
- Purpose: Human-readable design specs; authoritative source of intended behavior for all engine subsystems
- Generated: No — hand-authored
- Committed: Yes
- Critical rule: Read the relevant spec before modifying parser, VFS, commands, or folder structure

**`.claude/rules/`:**
- Purpose: Auto-loaded Claude rules that reference the corresponding `Especificaciones/` file based on which directory is being worked in
- Generated: No
- Committed: Yes

---

*Structure analysis: 2026-07-15*
