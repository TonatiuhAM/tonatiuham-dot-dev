# External Integrations

**Analysis Date:** 2026-07-15

## APIs & External Services

None. The application contains no calls to external APIs or third-party services in the current source code. All functionality is self-contained (simulated terminal with in-memory VFS).

## Data Storage

**Databases:**
- None. No database client, ORM, or connection configuration detected.

**File Storage:**
- Local filesystem only (static build output deployed to S3 as a hosting target, not used as runtime file storage)

**Caching:**
- None at application level. CDN-level caching via CloudFront is the deployment target (see Production Hosting below), but is not configured in the codebase.

## Authentication & Identity

**Auth Provider:**
- None. No authentication system is present.

## Monitoring & Observability

**Error Tracking:**
- None detected. No Sentry, Datadog, or equivalent SDK imported.

**Logs:**
- Browser `console` only (standard browser environment). No structured logging library.

## CI/CD & Deployment

**Hosting:**
- AWS S3 + CloudFront + Route53 (documented in `CLAUDE.md`)
- Deployment type: static site (SSG output from `astro build` → `dist/`)
- No infrastructure-as-code files (Terraform, CDK, CloudFormation, SAM) found in the repository

**CI Pipeline:**
- None configured. No `.github/workflows/`, `.circleci/`, or equivalent CI config files found.

## Environment Configuration

**Required env vars:**
- None currently required by the application code.

**Optional / future env vars:**
- `.env` and `.env.production` are listed in `.gitignore`, meaning they are expected to exist in future development but are not present now.

**Secrets location:**
- No secrets in repository. AWS credentials for deployment are expected to be provided externally (e.g., environment, AWS CLI profile, or CI secrets).

## Webhooks & Callbacks

**Incoming:**
- None. The site is fully static; there is no server to receive webhooks.

**Outgoing:**
- None.

## Astro-Internal Integrations

**Content Layer:**
- Astro's built-in content collections API (`import.meta.glob`) is planned for use in `src/lib/terminal/vfs/build-tree.ts` to load `src/content/vfs/**/*.md` files at build time. This is a first-party Astro feature, not an external integration.

**Island Hydration:**
- `<Terminal client:load />` in `src/pages/index.astro` uses Astro's first-party React island integration. React is a transitive dependency provided by Astro; no `@astrojs/react` adapter is explicitly declared in `package.json` yet.

---

*Integration audit: 2026-07-15*
