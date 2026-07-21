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
    // content stays the plain joined string so stdin-piping (e.g. through
    // grep/wc) keeps working unchanged, regardless of device — entries is
    // the structured form the renderer actually consumes (see ls.ts for the
    // same pattern), and is the only thing that differs by device.
    //
    // WR-02 (05-REVIEW.md): reading ctx.isMobile here is a deliberately
    // accepted, documented crack in the kernel's zero-UI-dependency
    // guarantee — see the long comment on TerminalContext.isMobile in
    // ../types.ts for why a clean removal wasn't performed in this fix pass.
    const desktopRows = composeSideBySide(ART_LINES, INFO_LINES);
    if (ctx.isMobile === true) {
      // Task 3 checkpoint round 4 (Plan 05-02): the human tester confirmed
      // the compact side-by-side art+info block (round 2's .line-banner
      // scaling) is liked, but wants the info block readable at normal
      // size — squeezed beside the tiny-scaled art it's unreadable. Stack
      // the info lines below the art instead, at their own "banner-info"
      // variant so theme.css can render them at the normal mobile body
      // size with natural wrapping (no horizontal scroll, ever — this is a
      // terminal simulator, not a real one). ART_LINES/INFO_LINES/
      // composeSideBySide stay byte-for-byte locked; only how their output
      // maps to `entries` differs here.
      const entries = [
        ...ART_LINES.map((text) => ({ text, variant: "banner" as const })),
        { text: "", variant: "default" as const },
        ...INFO_LINES.map((text) => ({ text, variant: "banner-info" as const })),
      ];
      return { kind: "text", content: desktopRows.join("\n"), entries };
    }
    return {
      kind: "text",
      content: desktopRows.join("\n"),
      // "banner" variant lets theme.css scale this block down as a unit on
      // mobile (Task 3 checkpoint round 2, Plan 05-02) without touching any
      // other command's output styling.
      entries: desktopRows.map((text) => ({ text, variant: "banner" as const })),
    };
  },
};
