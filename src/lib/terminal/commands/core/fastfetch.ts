// fastfetch — locked ASCII banner + system info, copied verbatim from
// Especificaciones/diseno-general.md ("Versión final acordada" + "ASCII art
// definitivo"). Do not reformat/re-indent the ASCII art block: the block
// characters must align exactly as specified there. Layout only: the two
// blocks are composed side-by-side (real-fastfetch style) via
// composeSideBySide below — none of the locked strings themselves change.
import type { Command } from "../types";

// Exported so fastfetch.test.ts can assert the mobile-branch `entries`
// output against these exact locked strings, instead of duplicating them.
export const ART_LINES = [
  `      ███      ▄██████▄  ███▄▄▄▄      ▄████████       ▄██████▄     ▄████████ `,
  `  ▀█████████▄ ███    ███ ███▀▀▀██▄   ███    ███      ███    ███   ███    ███ `,
  `     ▀███▀▀██ ███    ███ ███   ███   ███    ███      ███    ███   ███    █▀  `,
  `      ███   ▀ ███    ███ ███   ███   ███    ███      ███    ███   ███        `,
  `      ███     ███    ███ ███   ███ ▀███████████      ███    ███ ▀███████████ `,
  `      ███     ███    ███ ███   ███   ███    ███      ███    ███          ███ `,
  `      ███     ███    ███ ███   ███   ███    ███      ███    ███    ▄█    ███ `,
  `     ▄████▀    ▀██████▀   ▀█   █▀    ███    █▀        ▀██████▀   ▄████████▀  `,
];

export const INFO_LINES = [
  `OS: Tonatiuh Aguilar`,
  `Host: tonatiuham.dev`,
  `Shell: zsh`,
  `WM: Hyprland`,
  `Uptime: 23 años`,
  `Homelab packages: 4 (Immich, Jellyfin, AdGuard, Tailscale)`,
  `Building: Certificación RHCSA`,
  `Commands: Escribe 'help' para listar comandos disponibles`,
];

// Visual gap between the art column and the info column.
const COLUMN_GAP = "  ";

// Pure string composition (kernel stays plain-text/pipe-composable): pads
// every art row to the widest row's width, then appends the info line for
// that row index. Whichever list is shorter is padded with empty rows so
// the longer list's tail still lines up — general on purpose even though
// today's art/info lists happen to both be 8 lines.
export function composeSideBySide(art: readonly string[], info: readonly string[]): string[] {
  const artWidth = Math.max(0, ...art.map((line) => line.length));
  const rowCount = Math.max(art.length, info.length);
  const rows: string[] = [];
  for (let i = 0; i < rowCount; i++) {
    const artRow = (art[i] ?? "").padEnd(artWidth, " ");
    const infoRow = info[i] ?? "";
    rows.push(`${artRow}${COLUMN_GAP}${infoRow}`);
  }
  return rows;
}

export const fastfetch: Command = {
  name: "fastfetch",
  description: "Print a short system-info banner",
  execute(_args, _stdin, ctx) {
    // fastfetch runs exactly once, automatically, at page load — before the
    // user could possibly have opened a panel (cmatrix/tetris), since
    // opening one requires typing a command that can't fire before mount
    // completes. That makes "is a panel open right now" (unlike a static
    // device/mode flag such as the old ctx.isMobile, see 05-REVIEW.md
    // WR-02) an execution-time-accurate signal: it's always `false` for the
    // auto-run-at-mount case, and correctly `true` for the rarer case where
    // the user manually re-types `fastfetch` while a panel is already open.
    //
    // Behavior: no panel open (the common/default case, including every
    // auto-run) → side-by-side layout, matching a real fastfetch. A panel
    // open → stacked layout (art rows, blank separator, info rows), so the
    // narrower split-view terminal pane doesn't clip the art — sized via
    // CSS container queries in theme.css.
    const desktopRows = composeSideBySide(ART_LINES, INFO_LINES);
    const entries = ctx.hasActivePanel
      ? [
          ...ART_LINES.map((text) => ({ text, variant: "banner" as const })),
          { text: "", variant: "default" as const },
          ...INFO_LINES.map((text) => ({ text, variant: "banner-info" as const })),
        ]
      : desktopRows.map((text) => ({ text, variant: "banner" as const }));
    // content stays the plain joined string (art+info composed side-by-side)
    // so stdin-piping (e.g. through grep/wc) keeps working unchanged in
    // either branch — it's a plain-text fallback representation, unaffected
    // by which `entries` shape renders in scrollback.
    return { kind: "text", content: desktopRows.join("\n"), entries };
  },
};
