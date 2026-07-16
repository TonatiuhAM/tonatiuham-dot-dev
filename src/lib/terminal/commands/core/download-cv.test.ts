import { afterEach, describe, expect, it, vi } from "vitest";
import { makeTestVFS } from "../../vfs/test-helpers";
import { downloadCv } from "./download-cv";
import type { TerminalContext } from "../types";

function makeTestContext(): TerminalContext {
  return {
    vfs: makeTestVFS(),
    print: () => {},
    clear: () => {},
    history: [],
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("download-cv", () => {
  it("triggers a same-origin download via a fake anchor when document is available", () => {
    const clickSpy = vi.fn();
    const fakeAnchor = { click: clickSpy, href: "", download: "" };
    const createElementSpy = vi.fn(() => fakeAnchor);
    vi.stubGlobal("document", { createElement: createElementSpy });

    const ctx = makeTestContext();
    const result = downloadCv.execute([], "", ctx);

    expect(createElementSpy).toHaveBeenCalledTimes(1);
    expect(createElementSpy).toHaveBeenCalledWith("a");
    expect(fakeAnchor.href).toBe("/cv_actualizado.pdf");
    expect(fakeAnchor.download).toBe("cv_actualizado.pdf");
    expect(clickSpy).toHaveBeenCalledOnce();
    expect(result).toEqual({ kind: "text", content: "Descargando cv_actualizado.pdf..." });
  });

  it("returns a 'no disponible' error without throwing when document is not defined", () => {
    const ctx = makeTestContext();
    expect(() => downloadCv.execute([], "", ctx)).not.toThrow();
    expect(downloadCv.execute([], "", ctx)).toEqual({
      kind: "error",
      message: "download-cv: no disponible",
    });
  });
});
