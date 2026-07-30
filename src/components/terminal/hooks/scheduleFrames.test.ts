import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scheduleFrames } from "./scheduleFrames";
import type { LineVariant } from "../../../lib/terminal/commands/types";

function makeFrame(text: string): { text: string; variant: LineVariant }[] {
  return [{ text, variant: "banner" }];
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("scheduleFrames", () => {
  it("dispatches each frame immediately then at each successive interval", () => {
    const frames = [makeFrame("a"), makeFrame("b"), makeFrame("c")];
    const dispatchFrame = vi.fn();

    scheduleFrames(frames, dispatchFrame, 100);

    // Frame 0 is scheduled with a 0ms delay (fires "immediately" once the
    // fake-timer queue is flushed to t=0) rather than called synchronously —
    // this keeps every frame's dispatch going through the same setTimeout
    // mechanism instead of special-casing the first one.
    vi.advanceTimersByTime(0);
    expect(dispatchFrame).toHaveBeenCalledTimes(1);
    expect(dispatchFrame).toHaveBeenNthCalledWith(1, frames[0]);

    vi.advanceTimersByTime(100);
    expect(dispatchFrame).toHaveBeenCalledTimes(2);
    expect(dispatchFrame).toHaveBeenNthCalledWith(2, frames[1]);

    vi.advanceTimersByTime(100);
    expect(dispatchFrame).toHaveBeenCalledTimes(3);
    expect(dispatchFrame).toHaveBeenNthCalledWith(3, frames[2]);
  });

  it("calls dispatchFrame zero times for an empty frames array", () => {
    const dispatchFrame = vi.fn();
    scheduleFrames([], dispatchFrame, 100);
    vi.advanceTimersByTime(1000);
    expect(dispatchFrame).not.toHaveBeenCalled();
  });
});
