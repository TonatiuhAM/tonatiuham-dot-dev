import { describe, expect, it } from "vitest";
import { translateVfsError } from "./translateVfsError";

describe("translateVfsError", () => {
  it("translates 'No such file or directory' to Spanish-casual, non-standalone", () => {
    expect(translateVfsError("No such file or directory")).toEqual({
      message: "no existe el archivo o directorio",
      standalone: false,
    });
  });

  it("translates 'Not a directory' to Spanish-casual, non-standalone", () => {
    expect(translateVfsError("Not a directory")).toEqual({
      message: "no es un directorio",
      standalone: false,
    });
  });

  it("translates 'Not a file' to Spanish-casual, non-standalone", () => {
    expect(translateVfsError("Not a file")).toEqual({
      message: "no es un archivo",
      standalone: false,
    });
  });

  it("passes a root-restriction-style message through verbatim as standalone", () => {
    const rootMessage =
      "Se que te mata la curiosidad, pero verdaderamente no hay NADA que ver ;)";
    expect(translateVfsError(rootMessage)).toEqual({
      message: rootMessage,
      standalone: true,
    });
  });

  it("passes the binary-file message through verbatim as standalone", () => {
    const binaryMessage = "cat: archivo binario, usa 'download-cv' para descargarlo";
    expect(translateVfsError(binaryMessage)).toEqual({
      message: binaryMessage,
      standalone: true,
    });
  });

  it("returns the 'error desconocido' fallback without throwing on undefined input", () => {
    expect(() => translateVfsError(undefined)).not.toThrow();
    expect(translateVfsError(undefined)).toEqual({
      message: "error desconocido",
      standalone: false,
    });
  });

  it("returns the 'error desconocido' fallback for an empty string", () => {
    expect(translateVfsError("")).toEqual({
      message: "error desconocido",
      standalone: false,
    });
  });
});
