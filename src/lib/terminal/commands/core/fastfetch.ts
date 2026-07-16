// fastfetch — locked ASCII banner + system info, copied verbatim from
// Especificaciones/diseno-general.md ("Versión final acordada" + "ASCII art
// definitivo"). Do not reformat/re-indent the ASCII art block: the block
// characters must align exactly as specified there.
import type { Command } from "../types";

const BANNER_LINES = [
  `      ███      ▄██████▄  ███▄▄▄▄      ▄████████       ▄██████▄     ▄████████ `,
  `  ▀█████████▄ ███    ███ ███▀▀▀██▄   ███    ███      ███    ███   ███    ███ `,
  `     ▀███▀▀██ ███    ███ ███   ███   ███    ███      ███    ███   ███    █▀  `,
  `      ███   ▀ ███    ███ ███   ███   ███    ███      ███    ███   ███        `,
  `      ███     ███    ███ ███   ███ ▀███████████      ███    ███ ▀███████████ `,
  `      ███     ███    ███ ███   ███   ███    ███      ███    ███          ███ `,
  `      ███     ███    ███ ███   ███   ███    ███      ███    ███    ▄█    ███ `,
  `     ▄████▀    ▀██████▀   ▀█   █▀    ███    █▀        ▀██████▀   ▄████████▀  `,
  ``,
  `OS: Tonatiuh Aguilar`,
  `Host: tonatiuham.dev`,
  `Shell: zsh`,
  `WM: Hyprland`,
  `Uptime: 23 años`,
  `Homelab packages: 4 (Immich, Jellyfin, AdGuard, Tailscale)`,
  `Building: Certificación RHCSA`,
  `Commands: Escribe 'help' para listar comandos disponibles`,
];

export const fastfetch: Command = {
  name: "fastfetch",
  description: "Print a short system-info banner",
  execute(_args, _stdin, _ctx) {
    return { kind: "text", content: BANNER_LINES.join("\n") };
  },
};
