// music — prints the fixed personal/music.md file, no arguments taken
// (D-11: the backing file is still a TODO placeholder; the command mechanism
// itself must work regardless of content completeness).
import type { Command } from "../types";
import { translateVfsError } from "./translateVfsError";

const MUSIC_PATH = "personal/music.md";

export const music: Command = {
  name: "music",
  description: "Show music playlists",
  execute(_args, _stdin, ctx) {
    const result = ctx.vfs.cat(MUSIC_PATH);
    if (!result.ok || result.content === undefined) {
      const { message, standalone } = translateVfsError(result.error);
      return {
        kind: "error",
        message: standalone ? message : `music: ${MUSIC_PATH}: ${message}`,
      };
    }
    return { kind: "text", content: result.content };
  },
};
