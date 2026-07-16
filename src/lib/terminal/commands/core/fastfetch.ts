// fastfetch — locked ASCII banner + system info, copied verbatim from
// Especificaciones/diseno-general.md ("Versión final acordada" + "ASCII art
// definitivo"). Do not reformat/re-indent the ASCII art block: the block
// characters must align exactly as specified there. Layout only: the two
// blocks are composed side-by-side (real-fastfetch style) via
// composeSideBySide below — none of the locked strings themselves change.
import type { Command } from "../types";

const ART_LINES = [
  `      ███      ▄██████▄  ███▄▄▄▄      ▄████████       ▄██████▄     ▄████████ `,
  `  ▀█████████▄ ███    ███ ███▀▀▀██▄   ███    ███      ███    ███   ███    ███ `,
  `     ▀███▀▀██ ███    ███ ███   ███   ███    ███      ███    ███   ███    █▀  `,
  `      ███   ▀ ███    ███ ███   ███   ███    ███      ███    ███   ███        `,
  `      ███     ███    ███ ███   ███ ▀███████████      ███    ███ ▀███████████ `,
  `      ███     ███    ███ ███   ███   ███    ███      ███    ███          ███ `,
  `      ███     ███    ███ ███   ███   ███    ███      ███    ███    ▄█    ███ `,
  `     ▄████▀    ▀██████▀   ▀█   █▀    ███    █▀        ▀██████▀   ▄████████▀  `,
];

const INFO_LINES = [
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
  execute(_args, _stdin, _ctx) {
    return { kind: "text", content: composeSideBySide(ART_LINES, INFO_LINES).join("\n") };
  },
};
