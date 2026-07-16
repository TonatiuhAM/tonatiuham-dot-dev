import type { Command } from "../types";

// Public-served path — decoupled from the src/content/vfs Markdown-glob
// pipeline entirely (03-RESEARCH.md's "cv_actualizado.pdf not in the VFS
// tree" pitfall). Triggers a real download now, even though
// public/cv_actualizado.pdf is still placeholder bytes (D-12).
const CV_URL = "/cv_actualizado.pdf";

export const downloadCv: Command = {
  name: "download-cv",
  description: "Download the CV as PDF",
  execute(_args, _stdin, _ctx) {
    if (typeof document === "undefined") {
      // Defensive guard for any non-browser execution context; the command
      // is client-only in practice.
      return { kind: "error", message: "download-cv: no disponible" };
    }
    // Intentional, scoped exception to kernel purity: the enforced rule is
    // "no React import," not "no DOM API" — see RESEARCH.md Open Question #3.
    const link = document.createElement("a");
    link.href = CV_URL;
    link.download = "cv_actualizado.pdf";
    link.click();
    return { kind: "text", content: "Descargando cv_actualizado.pdf..." };
  },
};
