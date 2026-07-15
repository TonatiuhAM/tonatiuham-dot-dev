/// <reference types="vitest/config" />
import { getViteConfig } from "astro/config";

// Reuses Astro's own Vite pipeline (incl. the Markdown plugin) so `.md`
// imports keep `.rawContent()` inside the test run — a standalone Vite
// config would silently lose it (D-05).
export default getViteConfig({
  test: {},
});
