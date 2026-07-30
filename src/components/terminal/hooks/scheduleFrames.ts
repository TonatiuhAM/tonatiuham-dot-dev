// DOM-free timed-dispatch helper for any command's CommandResult.frames
// (D-06's animation mechanism, e.g. sl's train). Pure aside from setTimeout —
// no React/DOM dependency, matches this repo's Node-only Vitest environment
// and the computeSwipeClose.ts convention of pure-module + co-located test.
import type { LineVariant } from "../../../lib/terminal/commands/types";

export function scheduleFrames(
  frames: { text: string; variant: LineVariant }[][],
  dispatchFrame: (lines: { text: string; variant: LineVariant }[]) => void,
  intervalMs = 120,
): void {
  frames.forEach((frame, i) => {
    setTimeout(() => dispatchFrame(frame), i * intervalMs);
  });
}
