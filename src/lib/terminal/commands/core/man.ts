// man — real-Unix-style 4-section manual pages (NOMBRE/USO/DESCRIPCIÓN/EJEMPLOS),
// per Especificaciones/parser.md §9 and Especificaciones/diseno-general.md
// "Pager y comando man". Backed by a hardcoded lookup table since Command
// has no level/manPage fields (Claude's Discretion, 03-CONTEXT.md).
import type { Command } from "../types";
import { getCommand } from "../registry";

interface ManPage {
  usage: string;
  description: string;
  examples: string[];
}

// Covers every command registered by the end of Phase 3. Not all of these
// are registered yet when this Wave 2 task executes (tree/pwd/wc/fastfetch/
// history/contact/music/download-cv land via sibling Wave 2/3 plans) — man
// itself only depends on this static table, never on registration state.
const MAN_PAGES: Record<string, ManPage> = {
  cat: {
    usage: "cat <archivo>",
    description:
      "Imprime el contenido completo de un archivo como salida simple, sin paginación.",
    examples: ["cat about.md", 'cat about.md | grep "Linux"'],
  },
  cd: {
    usage: "cd [ruta]",
    description:
      "Cambia el directorio actual. Sin argumentos, regresa a /home/tonatiuham.",
    examples: ["cd personal", "cd ..", "cd"],
  },
  ls: {
    usage: "ls [-a] [ruta]",
    description:
      "Lista el contenido de un directorio. Con -a también muestra las entradas ocultas.",
    examples: ["ls", "ls -a", "ls development"],
  },
  tree: {
    usage: "tree [-a] [ruta]",
    description:
      "Dibuja la estructura de directorios con caracteres de Unix real (├──, └──, │). Con -a incluye las entradas ocultas.",
    examples: ["tree", "tree -a", "tree personal"],
  },
  whoami: {
    usage: "whoami",
    description: "Imprime el nombre del usuario actual de la terminal.",
    examples: ["whoami"],
  },
  pwd: {
    usage: "pwd",
    description: "Imprime la ruta absoluta del directorio actual.",
    examples: ["pwd"],
  },
  echo: {
    usage: "echo [texto...]",
    description: "Imprime sus argumentos tal cual, unidos por un espacio.",
    examples: ['echo "hola mundo"', "echo hola | grep h"],
  },
  grep: {
    usage: "grep <patrón> [archivo]",
    description:
      "Filtra líneas que coincidan con un patrón (regex). Standalone lee un archivo del VFS; recibiendo stdin por pipe, filtra esa entrada en su lugar.",
    examples: ["grep Linux about.md", 'cat about.md | grep "Linux"'],
  },
  wc: {
    usage: "wc [archivo]",
    description:
      "Cuenta líneas, palabras y caracteres. Standalone lee un archivo del VFS; recibiendo stdin por pipe, cuenta esa entrada en su lugar.",
    examples: ["wc about.md", "cat about.md | wc"],
  },
  help: {
    usage: "help",
    description:
      "Lista todos los comandos disponibles, agrupados por sección, tomados en vivo del registro de comandos.",
    examples: ["help"],
  },
  man: {
    usage: "man <comando>",
    description:
      "Muestra el manual de un comando: NOMBRE, USO, DESCRIPCIÓN y EJEMPLOS.",
    examples: ["man cat", "man grep"],
  },
  clear: {
    usage: "clear",
    description: "Limpia toda la salida acumulada en la terminal.",
    examples: ["clear"],
  },
  fastfetch: {
    usage: "fastfetch",
    description:
      "Muestra un banner de bienvenida corto con datos del sistema/perfil (estilo neofetch/fastfetch real).",
    examples: ["fastfetch"],
  },
  history: {
    usage: "history",
    description:
      "Imprime el historial de comandos ejecutados en la sesión, numerado igual que bash/zsh.",
    examples: ["history"],
  },
  contact: {
    usage: "contact",
    description: "Muestra la información de contacto: GitHub, LinkedIn, email.",
    examples: ["contact"],
  },
  music: {
    usage: "music",
    description: "Muestra playlists y links a Spotify/YouTube Music.",
    examples: ["music"],
  },
  "download-cv": {
    usage: "download-cv",
    description:
      "Dispara la descarga real del CV en PDF (cv_actualizado.pdf) en el navegador.",
    examples: ["download-cv"],
  },
  cmatrix: {
    usage: "cmatrix",
    description:
      "Abre un panel lateral con el efecto de lluvia estilo Matrix. No admite pipes ni redirección.",
    examples: ["cmatrix"],
  },
  tetris: {
    usage: "tetris",
    description:
      "Abre un panel lateral con una demo de Tetris que se juega sola (bot). No admite pipes ni redirección.",
    examples: ["tetris"],
  },
  about: {
    usage: "about",
    description: "Muestra información personal y trayectoria en un pager con formato.",
    examples: ["about"],
  },
  projects: {
    usage: "projects",
    description: "Muestra los proyectos de desarrollo en un pager con formato.",
    examples: ["projects"],
  },
  cv: {
    usage: "cv",
    description: "Muestra el currículum en un pager con formato.",
    examples: ["cv"],
  },
  less: {
    usage: "less",
    description:
      "Pagina el contenido de stdin, sin renderizar (recibe entrada por pipe).",
    examples: ["cat about.md | less"],
  },
};

export const man: Command = {
  name: "man",
  description: "Show the manual page for a command",
  execute(args, _stdin, _ctx) {
    const name = args[0] ?? "";
    const page = MAN_PAGES[name];
    if (!page) {
      return { kind: "text", content: `No hay entrada de manual para ${name}` };
    }
    // Prefer the live registry's description for the short NOMBRE line so it
    // never drifts from what `help` shows; fall back to this table's own
    // description when the command isn't registered yet at call time.
    const shortDesc = getCommand(name)?.description ?? page.description;
    const content = [
      "NOMBRE",
      `    ${name} - ${shortDesc}`,
      "",
      "USO",
      `    ${page.usage}`,
      "",
      "DESCRIPCIÓN",
      `    ${page.description}`,
      "",
      "EJEMPLOS",
      `    ${page.examples.join("\n    ")}`,
    ].join("\n");
    return { kind: "text", content };
  },
};
