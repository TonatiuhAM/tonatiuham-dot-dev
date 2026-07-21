import { describe, expect, it } from "vitest";
import type { CommandResult } from "../../../lib/terminal/commands/types";
import {
  buildPromptEchoLines,
  commandResultToLines,
  initialTerminalState,
  terminalReducer,
  type PagerData,
  type PanelData,
  type TerminalState,
} from "./terminalReducer";

describe("terminalReducer", () => {
  describe("APPEND_LINES", () => {
    it("assigns sequential ids starting at state.nextLineId", () => {
      const state: TerminalState = { ...initialTerminalState, nextLineId: 5 };
      const next = terminalReducer(state, {
        type: "APPEND_LINES",
        lines: [
          { text: "a", variant: "default" },
          { text: "b", variant: "default" },
        ],
      });
      expect(next.lines.map((l) => l.id)).toEqual([5, 6]);
      expect(next.nextLineId).toBe(7);
    });

    it("keeps only the most recent 500 lines after appending 600 across multiple dispatches", () => {
      let state = initialTerminalState;
      for (let batch = 0; batch < 6; batch++) {
        const lines = Array.from({ length: 100 }, (_, i) => ({
          text: `line-${batch * 100 + i}`,
          variant: "default" as const,
        }));
        state = terminalReducer(state, { type: "APPEND_LINES", lines });
      }
      expect(state.lines).toHaveLength(500);
      // The 101st appended line (index 100, "line-100") should be the first survivor.
      expect(state.lines[0]?.text).toBe("line-100");
      expect(state.lines[state.lines.length - 1]?.text).toBe("line-599");
      // ids never reused: nextLineId keeps advancing by the full append count.
      expect(state.nextLineId).toBe(600);
    });

    it("does not mutate commandHistory", () => {
      const state: TerminalState = {
        ...initialTerminalState,
        commandHistory: ["ls"],
      };
      const next = terminalReducer(state, {
        type: "APPEND_LINES",
        lines: [{ text: "x", variant: "default" }],
      });
      expect(next.commandHistory).toEqual(["ls"]);
    });
  });

  describe("CLEAR", () => {
    it("empties lines but preserves commandHistory and nextLineId", () => {
      const state: TerminalState = {
        lines: [{ id: 0, text: "a", variant: "default" }],
        nextLineId: 3,
        commandHistory: ["ls", "cd personal"],
        pagerOpen: null,
        activePanel: null,
      };
      const next = terminalReducer(state, { type: "CLEAR" });
      expect(next.lines).toEqual([]);
      expect(next.nextLineId).toBe(3);
      expect(next.commandHistory).toEqual(["ls", "cd personal"]);
    });
  });

  describe("PUSH_HISTORY", () => {
    it("appends the command to commandHistory with no cap", () => {
      const state: TerminalState = { ...initialTerminalState, commandHistory: ["ls"] };
      const next = terminalReducer(state, { type: "PUSH_HISTORY", command: "cd personal" });
      expect(next.commandHistory).toEqual(["ls", "cd personal"]);
    });
  });

  describe("OPEN_PAGER / CLOSE_PAGER", () => {
    it("OPEN_PAGER sets pagerOpen and CLOSE_PAGER clears it back to null, without touching other fields", () => {
      const pager: PagerData = { filename: "about.md", content: "# About", rendered: true };
      const state: TerminalState = {
        ...initialTerminalState,
        lines: [{ id: 0, text: "a", variant: "default" }],
        nextLineId: 1,
        commandHistory: ["ls"],
      };

      const opened = terminalReducer(state, { type: "OPEN_PAGER", pager });
      expect(opened.pagerOpen).toEqual(pager);
      expect(opened.lines).toEqual(state.lines);
      expect(opened.nextLineId).toBe(state.nextLineId);
      expect(opened.commandHistory).toEqual(state.commandHistory);

      const closed = terminalReducer(opened, { type: "CLOSE_PAGER" });
      expect(closed.pagerOpen).toBeNull();
      expect(closed.lines).toEqual(state.lines);
      expect(closed.nextLineId).toBe(state.nextLineId);
      expect(closed.commandHistory).toEqual(state.commandHistory);
    });

    // WR-01 regression: without this, a panel left open in state underneath
    // a pager (desktop split view) would silently resurrect itself once the
    // pager closed, since CLOSE_PAGER alone never touched activePanel.
    it("OPEN_PAGER clears any already-open activePanel (mutual exclusivity)", () => {
      const withPanel: TerminalState = {
        ...initialTerminalState,
        activePanel: { panelType: "cmatrix" },
      };
      const pager: PagerData = { filename: "about.md", content: "# About", rendered: true };
      const opened = terminalReducer(withPanel, { type: "OPEN_PAGER", pager });
      expect(opened.pagerOpen).toEqual(pager);
      expect(opened.activePanel).toBeNull();
    });
  });

  describe("OPEN_PANEL / CLOSE_PANEL", () => {
    it("OPEN_PANEL sets activePanel and CLOSE_PANEL clears it back to null, without touching other fields", () => {
      const panel: PanelData = { panelType: "cmatrix" };
      const state: TerminalState = {
        ...initialTerminalState,
        lines: [{ id: 0, text: "a", variant: "default" }],
        nextLineId: 1,
        commandHistory: ["ls"],
      };

      const opened = terminalReducer(state, { type: "OPEN_PANEL", panel });
      expect(opened.activePanel).toEqual(panel);
      expect(opened.lines).toEqual(state.lines);
      expect(opened.nextLineId).toBe(state.nextLineId);
      expect(opened.commandHistory).toEqual(state.commandHistory);
      expect(opened.pagerOpen).toEqual(state.pagerOpen);

      const closed = terminalReducer(opened, { type: "CLOSE_PANEL" });
      expect(closed.activePanel).toBeNull();
      expect(closed.lines).toEqual(state.lines);
      expect(closed.nextLineId).toBe(state.nextLineId);
      expect(closed.commandHistory).toEqual(state.commandHistory);
    });

    it("replaces activePanel with the new panel on a second OPEN_PANEL dispatch (single-slot, never stacks)", () => {
      const state: TerminalState = { ...initialTerminalState };
      const openedCmatrix = terminalReducer(state, {
        type: "OPEN_PANEL",
        panel: { panelType: "cmatrix" },
      });
      const openedTetris = terminalReducer(openedCmatrix, {
        type: "OPEN_PANEL",
        panel: { panelType: "tetris" },
      });
      expect(openedTetris.activePanel).toEqual({ panelType: "tetris" });
    });

    // WR-01 regression: symmetric with the OPEN_PAGER case above — opening a
    // panel while a pager is open (e.g. via the still-focused terminal input
    // in desktop split view) must not leave a stale pagerOpen behind.
    it("OPEN_PANEL clears any already-open pagerOpen (mutual exclusivity)", () => {
      const pager: PagerData = { filename: "about.md", content: "# About", rendered: true };
      const withPager: TerminalState = { ...initialTerminalState, pagerOpen: pager };
      const opened = terminalReducer(withPager, {
        type: "OPEN_PANEL",
        panel: { panelType: "tetris" },
      });
      expect(opened.activePanel).toEqual({ panelType: "tetris" });
      expect(opened.pagerOpen).toBeNull();
    });
  });
});

describe("buildPromptEchoLines", () => {
  it("returns a path line (prompt variant) followed by a `❯ cmd` line (default variant)", () => {
    expect(buildPromptEchoLines("/home/tonatiuham", "ls")).toEqual([
      { text: "tonatiuham@portfolio:/home/tonatiuham", variant: "prompt" },
      { text: "❯ ls", variant: "default" },
    ]);
  });

  it("reflects the cwd passed in, not any later cwd", () => {
    const lines = buildPromptEchoLines("/home/tonatiuham/personal", "cd ..");
    expect(lines[0]?.text).toBe("tonatiuham@portfolio:/home/tonatiuham/personal");
  });

  it("echoes blank input as a bare `❯ ` line", () => {
    const lines = buildPromptEchoLines("/home/tonatiuham", "");
    expect(lines[1]?.text).toBe("❯ ");
  });
});

describe("commandResultToLines", () => {
  it("returns entries unchanged for text with entries", () => {
    const result: CommandResult = {
      kind: "text",
      content: "",
      entries: [
        { text: "about.md", variant: "default" },
        { text: "personal", variant: "dir" },
      ],
    };
    expect(commandResultToLines(result)).toEqual(result.entries);
  });

  it("returns [] for text without entries and empty content", () => {
    const result: CommandResult = { kind: "text", content: "" };
    expect(commandResultToLines(result)).toEqual([]);
  });

  it("splits multi-line content into default-variant lines when no entries present", () => {
    const result: CommandResult = { kind: "text", content: "line one\nline two\nline three" };
    expect(commandResultToLines(result)).toEqual([
      { text: "line one", variant: "default" },
      { text: "line two", variant: "default" },
      { text: "line three", variant: "default" },
    ]);
  });

  it("returns a single-line array for single-line content without entries", () => {
    const result: CommandResult = { kind: "text", content: "hello" };
    expect(commandResultToLines(result)).toEqual([{ text: "hello", variant: "default" }]);
  });

  it("returns one error-variant entry for error results", () => {
    const result: CommandResult = { kind: "error", message: "command not found: foo" };
    expect(commandResultToLines(result)).toEqual([
      { text: "command not found: foo", variant: "error" },
    ]);
  });

  it("returns [] for clear results", () => {
    const result: CommandResult = { kind: "clear" };
    expect(commandResultToLines(result)).toEqual([]);
  });

  it("returns [] for panel results (handled upstream by useTerminal, not this function)", () => {
    const result: CommandResult = { kind: "panel", panelType: "cmatrix" };
    expect(commandResultToLines(result)).toEqual([]);
  });

  it("returns [] for pager results (handled upstream by useTerminal, not this function)", () => {
    const result: CommandResult = {
      kind: "pager",
      content: "raw content",
      filename: "about.md",
      rendered: true,
    };
    expect(commandResultToLines(result)).toEqual([]);
  });
});
