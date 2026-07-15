# Technology Stack

**Analysis Date:** 2026-07-15

## Languages

**Primary:**
- TypeScript 6.0.3 - All source files under `src/` (`.ts`, `.tsx`, `.astro` frontmatter)

**Secondary:**
- CSS - Global theme in `src/styles/theme.css`
- Markdown - VFS content files under `src/content/vfs/**/*.md`

## Runtime

**Environment:**
- Node.js >= 22.12.0 (enforced via `engines` in `package.json`)

**Package Manager:**
- npm
- Lockfile: `package-lock.json` present (lockfileVersion 3)

## Frameworks

**Core:**
- Astro 7.0.9 - Static site generator; entry config at `astro.config.mjs` (currently bare `defineConfig({})`)
- React (via Astro island hydration) - Interactive terminal UI under `src/components/terminal/`; React is a transitive dependency of Astro, not declared directly in `package.json`

**Testing:**
- Vitest - Referenced in `CLAUDE.md` as the designated test framework; no config file present yet (not installed as an explicit dependency in current `package.json`)

**Build/Dev:**
- Vite 8.1.4 - Bundler used internally by Astro
- esbuild 0.28.1 - Transformer used by Vite/Astro internally
- rolldown 1.1.5 - Bundler used by Vite internally
- lightningcss 1.32.0 - CSS processing used by Vite/Astro

## Key Dependencies

**Critical:**
- `astro` ^7.0.9 - Core framework; drives SSG build, dev server, and island hydration
- `typescript` ^6.0.3 - Strict mode TypeScript compilation; config at `tsconfig.json` (extends `astro/tsconfigs/strict`)
- `@astrojs/check` ^0.9.9 - Type-checking for `.astro` files (Volar-based)

**Infrastructure:**
- `prettier` 3.29.5 (transitive) - Available via Volar service for editor formatting; no top-level `.prettierrc` config file
- `shiki` 4.3.1 (transitive) - Syntax highlighting used by Astro internally
- `zod` 4.4.3 (transitive) - Schema validation used by Astro content layer

## Configuration

**Environment:**
- `.env` and `.env.production` are `.gitignore`d (no such files exist currently)
- No environment variables are required by current implementation
- `src/env.d.ts` provides Astro environment type declarations

**Build:**
- `astro.config.mjs` - Astro build config (currently empty `defineConfig({})`)
- `tsconfig.json` - Extends `astro/tsconfigs/strict`; includes `.astro/types.d.ts`, excludes `dist/`

## Platform Requirements

**Development:**
- Node.js >= 22.12.0
- `npm run dev` → `astro dev` (Vite dev server with HMR)
- `npm run build` → `astro build` (static output to `dist/`)
- `npm run preview` → `astro preview` (serve built output)

**Production:**
- Deployment target: AWS S3 + CloudFront + Route53 (Cloud Resume Challenge architecture, documented in `CLAUDE.md`)
- Build output: static files in `dist/` (SSG — no server runtime required)

---

*Stack analysis: 2026-07-15*
