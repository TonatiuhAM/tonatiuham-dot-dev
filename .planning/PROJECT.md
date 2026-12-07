# tonatiuham.dev — Portfolio Terminal

## What This Is

`tonatiuham.dev` es un portfolio personal construido como una terminal interactiva falsa. Los visitantes navegan información profesional/personal de Tonatiuh Aguilar escribiendo comandos reales (ls, cd, cat, grep, pipes) sobre un VFS simulado en memoria. La UI es un React island montado sobre Astro SSG, desplegado en AWS (S3 + CloudFront + Route53) como parte del Cloud Resume Challenge.

## Core Value

Que el terminal funcione de verdad: comandos que responden correctamente, un VFS navegable y un parser que no rompe — la estética y los easter eggs son secundarios si la mecánica core falla.

## Requirements

### Validated

- ✓ Scaffold Astro + TypeScript strict — existente
- ✓ Diseño de specs completo (parser, VFS, comandos, diseño general) — documentado en `Especificaciones/`
- ✓ FOUN-01 a FOUN-05 — Validado en Phase 1 (Foundation): `@astrojs/react` instalado y wireado, Terminal monta con `client:only="react"` sin hydration mismatches, `buildTree()` lee `src/content/vfs/**/*.md` en build time (probado con Vitest), iOS safe-area (`viewport-fit=cover` + `env(safe-area-inset-bottom)`) implementado
- ✓ KERN-* — Validado en Phase 2 (Terminal Kernel): lexer/parser/executor pipeline síncrono con early-exit, VFS con overlay de escritura y root restringido, registry de comandos
- ✓ N1-01 a N1-17, UI-01 a UI-07, VIS-01 a VIS-04 — Validado en Phase 3 (React UI + Level 1 Commands): catálogo completo de 19 comandos registrados y funcionando en navegador real (verificación humana en 3 rondas), `useReducer` con cap de 500 líneas, links XSS-safe, Tokyo Night + JetBrains Mono self-hosted, prompt de 2 líneas fijo abajo estilo Warp con autofocus y scroll-follow

### Active

**Motor del terminal (kernel TypeScript puro):**
- [ ] Lexer/tokenizer: WORD, PIPE, REDIRECT_OUT, REDIRECT_APPEND, EOF
- [ ] Parser sintáctico → AST Pipeline (gramática: pipeline := command (PIPE command)*)
- [ ] VFS: nodos File/Dir/Binary + resolvePath() + getNode() + overlay de escritura (build-tree ya construye el árbol de solo-lectura; falta la clase VFS con resolve/ls/cd/cat)
- [ ] Registro de comandos (registry.ts) con contrato `execute(args, stdin, ctx) → CommandResult`
- [ ] Executor: ejecuta pipelines completos (etapas secuenciales stdin→stdout)

**Comandos Nivel 1 (output directo):**
- [ ] `help`, `whoami`, `clear`, `fastfetch` (con banner ASCII TONA + info)
- [ ] `ls` (respeta hidden/-a, restricted), `cd`, `cat` (maneja binarios, restricted)
- [ ] `contact`, `music`, `grep`, `wc`, `download-cv`, `man`

**Comandos Nivel 2 (pager):**
- [ ] `about`, `projects`, `cv` → pager con markdown renderizado (rendered: true)
- [ ] `less` vía pipe → pager raw sin renderizar (rendered: false)
- [ ] Navegación del pager: j/k/flechas, espacio/b, g/G, q/Esc + barra de estado

**Comandos/paneles especiales:**
- [ ] `cmatrix` — efecto matrix en panel lateral (55/45 split)
- [ ] `tetris` — tetris jugable en panel lateral
- [ ] Easter eggs: `sl`, `cowsay`, `sudo`, traps del VFS

**VFS content:**
- [ ] `tonatiuham/README.md`, `personal/about.md`, `personal/music.md`
- [ ] `development/taqueria-pdv.md`, `homelab.md`, `dotfiles.md`, `portafolio.md`
- [ ] `profession/cv.md`, `profession/contact.md`
- [ ] Carpetas trampa en `/home/`: no-mires-aqui/, definitely-nothing/, .secret-files/, area51/, rm-rf-slash/
- [ ] Nodos decorativos cmatrix/tetris en `/home/` (muestran link a repo en cat)

**UI / React island:**
- [ ] Terminal.tsx + TerminalOutput.tsx + TerminalInput.tsx + TerminalPrompt.tsx
- [ ] Hooks: useTerminal.ts, useCommandHistory.ts, useKeyboardShortcuts.ts
- [ ] Tema Tokyo Night, JetBrains Mono, prompt 2 líneas (`usuario@host:ruta` / `❯`)
- [ ] Cursor bloque parpadeante, fondo glassmorphism con fallback sólido

**Mobile UX:**
- [ ] 100dvh, sin autofocus en mobile, barra de chips (help/about/projects/cv/contact)
- [ ] Paneles en mobile = full-width (reemplazan terminal), botón ✕ + swipe-down

**Infraestructura AWS:**
- [ ] S3 bucket + CloudFront + Route53 configurados
- [ ] Pipeline de deploy (script o CI) que construye y sube a S3 + invalida cache

### Out of Scope

- Backend / servidor runtime — SSG puro, sin edge functions ni API routes
- Persistencia en localStorage del VFS overlay — se resetea al refrescar (decisión abierta para futuro)
- OAuth o autenticación — portfolio público, sin login
- Temas adicionales más allá de Tokyo Night — no vale la complejidad ahora
- Soporte a múltiples idiomas (i18n) — todo en español/inglés mezclado como está
- Pipes en posición no-final con `less` o comandos de panel — error de sintaxis explícito

## Context

- **Specs completas**: `Especificaciones/` contiene parser.md, vfs.md, estructura.md y diseno-general.md — son la fuente de verdad técnica. Toda decisión de implementación debe respetar lo que está ahí.
- **Scaffold existente**: Astro 7 + TypeScript strict en Node ≥ 22. No hay código de terminal todavía — solo estructura de carpetas de `src/`.
- **Codebase map**: `.planning/codebase/` tiene análisis de stack, arquitectura, convenciones.
- **Filosofía**: el motor (parser, VFS, commands) es TypeScript puro sin imports de React. Los hooks y componentes consumen el motor — no tienen lógica de negocio.
- **Contenido pendiente**: `about.md` y `music.md` están en refinamiento — las fases de contenido se hacen al final, no bloquean la mecánica.
- **Cloud Resume Challenge**: la arquitectura AWS no es arbitraria — es parte del objetivo de demostrar habilidades cloud.

## Constraints

- **Tech stack**: Astro (SSG) + React islands + TypeScript strict — sin cambiar el framework sin discutir primero
- **Dependencias**: no agregar npm packages sin preguntar — el proyecto prioriza pocas dependencias (CLAUDE.md)
- **Tests**: ninguna implementación está terminada sin pruebas co-locadas (Vitest) — ni siquiera una función del parser (CLAUDE.md)
- **Separación de capas**: el kernel (parser/VFS/commands) no puede importar React bajo ningún concepto
- **Sin emojis en mensajes del VFS**: los mensajes de las traps y respuestas del terminal van sin emojis (spec confirmada)
- **AWS**: deploy a S3 + CloudFront — no Vercel, no Netlify, no cambiar por conveniencia

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Terminal falso como centro del portafolio | Diferenciador — la mayoría de portfolios son pages estáticas; esto demuestra conocimiento de Unix/shell a la vez que es interactivo | — Pending |
| SSG (Astro) no SPA | Portfolio no necesita routing dinámico ni data fetching — el terminal es stateful en cliente pero la página es estática | — Pending |
| Motor separado de React | Testeable con Vitest sin montar UI; portable si el framework cambia | — Pending |
| content/vfs/ como espejo 1:1 del árbol VFS | Un solo árbol que mantener — la ruta del archivo en disco ES la ruta del VFS | — Pending |
| Overlay de escritura separado del árbol readonly | El árbol de build time es inmutable; los archivos creados en sesión viven en estado React | — Pending |
| `cv_actualizado.pdf` como tipo "binary" separado | Deja la decisión de comportamiento de `cat` abierta sin rediseñar el tipado | — Pending |
| Tokyo Night + JetBrains Mono | Coherencia con el setup real de Hyprland de Tonatiuh; JetBrains Mono soporta los caracteres Unicode del ASCII art | — Pending |
| Eje del fastfetch: Linux/sysadmin, no "programador" | El portfolio refleja la identidad real — Linux, homelab, RHCSA — no solo código | — Pending |

---

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd:complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-07-16 after Phase 3 (React UI + Level 1 Commands) completion*
