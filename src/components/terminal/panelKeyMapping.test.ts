import { describe, expect, it } from "vitest";
import { mapKeyToPanelAction } from "./panelKeyMapping";

describe("mapKeyToPanelAction", () => {
  it("maps q and Escape to close", () => {
    expect(mapKeyToPanelAction("q")).toBe("close");
    expect(mapKeyToPanelAction("Escape")).toBe("close");
  });

  it("returns null for unmapped keys", () => {
    expect(mapKeyToPanelAction("a")).toBeNull();
    expect(mapKeyToPanelAction("j")).toBeNull();
  });
});
