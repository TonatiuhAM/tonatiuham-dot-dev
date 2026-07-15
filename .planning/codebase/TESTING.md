# Testing Patterns

**Analysis Date:** 2026-07-15

## Test Framework

**Runner:**
- Vitest (specified in `CLAUDE.md`; no config file present yet — `vitest.config.*` not found)
- Config: not yet created; will be `vitest.config.ts` at project root when added

**Assertion Library:**
- Vitest built-in (`expect`)

**Run Commands:**
```bash
npx vitest              # Run all tests (watch mode)
npx vitest run          # Run all tests once (CI mode)
npx vitest run --coverage  # Run with coverage report
```

Note: no `test` script is defined in `package.json` yet. Add `"test": "vitest run"` and `"test:watch": "vitest"` when writing the first test file.

## Test File Organization

**Location:**
- Co-located alongside the file under test — NOT in a separate `tests/` directory
- `src/lib/terminal/parser/lexer.ts` → `src/lib/terminal/parser/lexer.test.ts`
- `src/lib/terminal/parser/parser.ts` → `src/lib/terminal/parser/parser.test.ts`
- `src/lib/terminal/vfs/vfs.ts` → `src/lib/terminal/vfs/vfs.test.ts`
- `src/lib/terminal/commands/core/ls.ts` → `src/lib/terminal/commands/core/ls.test.ts`

**Naming:**
- `<filename>.test.ts` for pure TypeScript modules
- `<filename>.test.tsx` for React components (if needed)

**Structure:**
```
src/lib/terminal/
├── parser/
│   ├── lexer.ts
│   ├── lexer.test.ts       ← co-located
│   ├── parser.ts
│   ├── parser.test.ts      ← co-located
│   └── types.ts
├── vfs/
│   ├── vfs.ts
│   ├── vfs.test.ts         ← co-located
│   ├── build-tree.ts
│   ├── build-tree.test.ts  ← co-located
│   └── nodes.ts
├── commands/
│   ├── registry.ts
│   ├── registry.test.ts    ← co-located
│   ├── core/
│   │   ├── ls.ts
│   │   ├── ls.test.ts      ← co-located
│   │   └── ...
│   └── fun/
│       └── ...
└── executor.ts
    executor.test.ts        ← co-located
```

## Test Structure

**Suite Organization:**
```typescript
import { describe, it, expect } from 'vitest';
import { tokenize } from './lexer';

describe('tokenize', () => {
  it('tokenizes a simple command word', () => {
    const tokens = tokenize('ls');
    expect(tokens).toEqual([
      { kind: 'word', value: 'ls' },
      { kind: 'eof', value: '' },
    ]);
  });

  it('returns empty token list for empty input', () => {
    const tokens = tokenize('');
    expect(tokens).toEqual([{ kind: 'eof', value: '' }]);
  });
});
```

**Patterns:**
- Setup: inline — pure functions need no shared setup. VFS tests may use `beforeEach` to construct a fresh `VFS` instance.
- Teardown: not needed for pure functions; use `afterEach` only if global state is mutated.
- Assertion: `expect(result).toEqual(expected)` for structural comparisons; `expect(result).toBe(expected)` for primitives.

**Minimum test coverage per public function:**
- At least one happy-path case
- At least one error case or edge case
- This is a hard rule from `CLAUDE.md`: "No implementation is considered done without its tests."

## Mocking

**Framework:** Vitest built-in (`vi.fn()`, `vi.mock()`)

**Patterns:**
```typescript
import { vi, describe, it, expect, beforeEach } from 'vitest';
import type { CommandContext } from '../types';

// Build a minimal mock CommandContext for command unit tests
function makeCtx(overrides?: Partial<CommandContext>): CommandContext {
  return {
    args: [],
    flags: {},
    vfs: {} as any,   // replace with real VFS instance when testing VFS-dependent commands
    print: vi.fn(),
    clear: vi.fn(),
    ...overrides,
  };
}

describe('clear command', () => {
  it('calls ctx.clear()', () => {
    const ctx = makeCtx();
    clear.execute(ctx);
    expect(ctx.clear).toHaveBeenCalledOnce();
  });
});
```

**What to Mock:**
- `ctx.print` and `ctx.clear` callbacks when testing command output — use `vi.fn()` and assert call arguments
- `import.meta.glob` when testing `build-tree.ts` — Vitest supports this via config or manual mock
- External I/O (file reads, network) — none exist in the current codebase

**What NOT to Mock:**
- The `VFS` class itself when testing commands that depend on it — construct a real VFS with a minimal test tree
- Parser functions (`tokenize`, `parse`) — they are pure functions, test them directly with string inputs
- Registry functions (`getCommand`, `getAllCommands`) — test them by calling `register()` in test setup

## Fixtures and Factories

**Test Data:**
```typescript
// Build a minimal VFS tree for tests — define in a shared test helper
import type { DirNode } from '../vfs/nodes';
import { VFS } from '../vfs/vfs';

export function makeTestTree(): DirNode {
  return {
    name: '/',
    type: 'dir',
    locked: true,
    children: [
      {
        name: 'home',
        type: 'dir',
        children: [
          {
            name: 'tonatiuham',
            type: 'dir',
            children: [
              { name: 'about.md', type: 'file', content: '# About\nTest content' },
            ],
          },
        ],
      },
    ],
  };
}

export function makeTestVFS(): VFS {
  return new VFS(makeTestTree(), '/home/tonatiuham');
}
```

**Location:**
- Shared test helpers: co-locate near the relevant module (e.g., `src/lib/terminal/vfs/test-helpers.ts`) or inline within the test file if used only once.
- No `__fixtures__` directory convention established yet.

## Coverage

**Requirements:** No coverage threshold configured yet. `CLAUDE.md` mandates tests for every public function but does not specify a percentage target.

**View Coverage:**
```bash
npx vitest run --coverage
```

## Test Types

**Unit Tests:**
- Primary test type for this codebase
- Scope: single function or class in isolation
- Targets: `tokenize`, `parse`, `VFS` methods, each `Command.execute`, `register`/`getCommand`, `execute` (executor)
- No React component testing currently required — components are stubs returning `null`

**Integration Tests:**
- `executor.ts` tests constitute light integration tests: input string → `parse` → `getCommand` → `execute` → assert `ctx.print` calls
- Build: `build-tree.ts` requires a mocked `import.meta.glob` — test that the resulting `DirNode` tree has the expected shape

**E2E Tests:**
- Not configured. No Playwright or Cypress detected.

## Common Patterns

**Async Testing:**
```typescript
import { describe, it, expect } from 'vitest';
import { execute } from '../executor';

describe('execute', () => {
  it('prints error for unknown command', async () => {
    const print = vi.fn();
    await execute('nonexistent', { vfs: makeTestVFS(), print, clear: vi.fn() });
    expect(print).toHaveBeenCalledWith('command not found: nonexistent');
  });
});
```

**Error Testing:**
```typescript
describe('VFS.cd', () => {
  it('returns ok: false for non-existent path', () => {
    const vfs = makeTestVFS();
    const result = vfs.cd('/home/does-not-exist');
    expect(result.ok).toBe(false);
    expect(result.error).toBeDefined();
  });
});
```

**Parser edge cases:**
```typescript
describe('tokenize', () => {
  it('treats unclosed quote as a regular word (no throw)', () => {
    // Per spec: lexer never throws on unclosed quotes — flushes buffer as WORD
    expect(() => tokenize('"unclosed')).not.toThrow();
  });

  it('tokenizes pipe operator', () => {
    const tokens = tokenize('ls | cat');
    expect(tokens.some(t => t.kind === 'pipe')).toBe(true);
  });
});
```

**Rule from CLAUDE.md:** Run the full test suite before marking any task complete.

---

*Testing analysis: 2026-07-15*
