import { describe, expect, it } from "vitest";
import { mapKeyToPagerAction } from "./pagerKeyMapping";

describe("mapKeyToPagerAction", () => {
  it("maps j and ArrowDown to line-down", () => {
    expect(mapKeyToPagerAction("j")).toBe("line-down");
    expect(mapKeyToPagerAction("ArrowDown")).toBe("line-down");
  });

  it("maps k and ArrowUp to line-up", () => {
    expect(mapKeyToPagerAction("k")).toBe("line-up");
    expect(mapKeyToPagerAction("ArrowUp")).toBe("line-up");
  });

  it("maps space and PageDown to page-down", () => {
    expect(mapKeyToPagerAction(" ")).toBe("page-down");
    expect(mapKeyToPagerAction("PageDown")).toBe("page-down");
  });

  it("maps b and PageUp to page-up", () => {
    expect(mapKeyToPagerAction("b")).toBe("page-up");
    expect(mapKeyToPagerAction("PageUp")).toBe("page-up");
  });

  it("maps g to top", () => {
    expect(mapKeyToPagerAction("g")).toBe("top");
  });

  it("maps G to bottom", () => {
    expect(mapKeyToPagerAction("G")).toBe("bottom");
  });

  it("maps q and Escape to close", () => {
    expect(mapKeyToPagerAction("q")).toBe("close");
    expect(mapKeyToPagerAction("Escape")).toBe("close");
  });

  it("returns null for unmapped keys", () => {
    expect(mapKeyToPagerAction("a")).toBeNull();
  });
});
