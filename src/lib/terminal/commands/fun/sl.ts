// sl — the classic `sl` typo-of-`ls` joke: an ASCII steam locomotive crosses
// the screen. D-06 requires this to be a frame-by-frame animation (successive
// timed scrollback appends), not a single static block — see
// useTerminal.ts's frames-check (wired in Task 3 / scheduleFrames.ts) for how
// TRAIN_FRAMES actually gets dispatched over time.
import type { Command, LineVariant } from "../types";

// Classic locomotive silhouette (locomotive body, wheels, coupling rod).
// TRAIN_LINES[0] intentionally has zero leading whitespace of its own so
// frame indentation alone drives the leading-space count asserted in
// sl.test.ts (frame 0 = fully indented/off-screen-right, last frame = 0).
export const TRAIN_LINES: string[] = [
  "====        ________                ___________",
  "_D _|  |_______/        \\__I_I_____===__|_________|",
  " |(_)---  |   H\\________/ |   |        =|___ ___|",
  " /     |  |   H  |  |     |   |         ||_| |_||",
  "|      |  |   H  |__--------------------| [___] |",
  "| ________|___H__/__|_____/[][]~\\_______|       |",
  "|/ |   |-----------I_____I [][] []  D   |=======|__",
  "/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Pl__|___________)",
  "|/-=|___|=  O=====O=====O=====O   |_____/~\\___/",
  " \\_/      \\__/  \\__/  \\__/  \\__/      \\_/",
];

// FRAME_COUNT / STEP are Claude's discretion per CONTEXT.md (exact frame
// count/character design unspecified, as long as it animates per D-06).
const FRAME_COUNT = 10;
const STEP = 6;

// Frame i's indentation shrinks by STEP each step, reaching 0 at the last
// frame — the train starts off-screen-right (frame 0) and arrives at the
// left margin (last frame). Every frame keeps the exact same TRAIN_LINES
// shape, only the shared indentation prefix changes.
export const TRAIN_FRAMES: { text: string; variant: LineVariant }[][] = Array.from(
  { length: FRAME_COUNT },
  (_, i) => {
    const indent = " ".repeat(Math.max(0, (FRAME_COUNT - 1 - i) * STEP));
    return TRAIN_LINES.map((line) => ({ text: indent + line, variant: "banner" as const }));
  },
);

export const sl: Command = {
  name: "sl",
  description: "Steam locomotive (typo joke for ls)",
  execute(_args, _stdin, _ctx) {
    const lastFrame = TRAIN_FRAMES[TRAIN_FRAMES.length - 1];
    return {
      kind: "text",
      content: lastFrame.map((l) => l.text).join("\n"),
      frames: TRAIN_FRAMES,
    };
  },
};
