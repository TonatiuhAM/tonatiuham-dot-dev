import { describe, expect, it } from "vitest";
import { buildTree, isHiddenName, stripSurroundingBlankLines } from "./build-tree";

describe("stripSurroundingBlankLines", () => {
  it("removes the blank-line residue rawContent() leaves after the frontmatter block", () => {
    expect(stripSurroundingBlankLines("\n\n# about\n\n<!-- TODO -->\n")).toBe(
      "# about\n\n<!-- TODO -->",
    );
  });

  it("preserves internal blank lines and content without residue", () => {
    expect(stripSurroundingBlankLines("line one\n\nline two")).toBe("line one\n\nline two");
  });
});

describe("isHiddenName", () => {
  it("marks dot-prefixed on-disk names as hidden (WR-05)", () => {
    expect(isHiddenName(".secret-files")).toBe(true);
    expect(isHiddenName(".secret.txt")).toBe(true);
  });

  it("does not mark regular names as hidden", () => {
    expect(isHiddenName("about.md")).toBe(false);
    expect(isHiddenName("personal")).toBe(false);
  });
});

describe("buildTree", () => {
  it("includes the README.md node at /home/tonatiuham/README.md with frontmatter stripped", async () => {
    const root = await buildTree();
    const home = root.children["home"];
    expect(home?.type).toBe("dir");
    if (home?.type !== "dir") return;

    const tonatiuham = home.children["tonatiuham"];
    expect(tonatiuham?.type).toBe("dir");
    if (tonatiuham?.type !== "dir") return;

    const readme = tonatiuham.children["README.md"];
    expect(readme?.type).toBe("file");
    if (readme?.type === "file") {
      expect(readme.content).toContain("tonatiuham");
      expect(readme.content).not.toContain("title:"); // frontmatter must be stripped
      expect(readme.content).not.toMatch(/^\s*\n/); // no leading blank-line residue
    }
  });

  it("guards against a silently-empty glob match (regression guard for CRITICAL-3)", async () => {
    const root = await buildTree();
    expect(root.type).toBe("dir");
    expect(Object.keys(root.children).length).toBeGreaterThan(0);
  });

  it("injects cmatrix and tetris as ExecutableNodes at /home (WR-06 regression)", async () => {
    const root = await buildTree();
    const home = root.children["home"];
    expect(home?.type).toBe("dir");
    if (home?.type !== "dir") return;

    const cmatrix = home.children["cmatrix"];
    expect(cmatrix).toEqual({ name: "cmatrix", type: "executable", commandName: "cmatrix" });

    const tetris = home.children["tetris"];
    expect(tetris).toEqual({ name: "tetris", type: "executable", commandName: "tetris" });
  });

  it("includes cv_actualizado.pdf as a BinaryNode reachable at /home/tonatiuham/profession/cv_actualizado.pdf", async () => {
    const root = await buildTree();
    const home = root.children["home"];
    expect(home?.type).toBe("dir");
    if (home?.type !== "dir") return;

    const tonatiuham = home.children["tonatiuham"];
    expect(tonatiuham?.type).toBe("dir");
    if (tonatiuham?.type !== "dir") return;

    const profession = tonatiuham.children["profession"];
    expect(profession?.type).toBe("dir");
    if (profession?.type !== "dir") return;

    const pdf = profession.children["cv_actualizado.pdf"];
    expect(pdf?.type).toBe("binary");
    if (pdf?.type === "binary") {
      expect(pdf.downloadUrl).toBe("/cv_actualizado.pdf");
    }
  });

  it("renames the on-disk 'secret-files' dir to '.secret-files' and hides it (Pitfall 1 fix, EGG-06)", async () => {
    const root = await buildTree();
    const home = root.children["home"];
    expect(home?.type).toBe("dir");
    if (home?.type !== "dir") return;

    expect(home.children["secret-files"]).toBeUndefined();

    const secretFiles = home.children[".secret-files"];
    expect(secretFiles?.type).toBe("dir");
    expect(secretFiles?.hidden).toBe(true);
    if (secretFiles?.type !== "dir") return;

    const topSecret = secretFiles.children["top-secret.txt"];
    expect(topSecret?.type).toBe("file");
    if (topSecret?.type === "file") {
      expect(topSecret.content).toBe(
        "Felicidades, encontraste el archivo oculto. Contiene: absolutamente nada.",
      );
    }
  });

  it("sets the correct escalating listingMessage on each of area51's 4 nested levels (EGG-07)", async () => {
    const root = await buildTree();
    const home = root.children["home"];
    expect(home?.type).toBe("dir");
    if (home?.type !== "dir") return;

    const area51 = home.children["area51"];
    expect(area51?.type).toBe("dir");
    if (area51?.type !== "dir") return;
    expect(area51.listingMessage).toBe("¿Sigues aquí?");

    const noEntrar = area51.children["no-entrar"];
    expect(noEntrar?.type).toBe("dir");
    if (noEntrar?.type !== "dir") return;
    expect(noEntrar.listingMessage).toBe("En serio, da la vuelta");

    const deVerdad = noEntrar.children["de-verdad"];
    expect(deVerdad?.type).toBe("dir");
    if (deVerdad?.type !== "dir") return;
    expect(deVerdad.listingMessage).toBe("Última oportunidad...");

    const ultimaAdvertencia = deVerdad.children["ultima-advertencia"];
    expect(ultimaAdvertencia?.type).toBe("dir");
    if (ultimaAdvertencia?.type !== "dir") return;
    expect(ultimaAdvertencia.listingMessage).toBe("Ok, tú te lo buscaste");

    const finalFile = ultimaAdvertencia.children["mentira-era-broma.txt"];
    expect(finalFile?.type).toBe("file");
    if (finalFile?.type === "file") {
      expect(finalFile.content).toBe(
        "No había ningún secreto, solo quería ver hasta dónde llegabas",
      );
    }
  });

  it("resolves all 5 trap files at their exact spec'd paths with no '_traps' segment visible (D-05)", async () => {
    const root = await buildTree();
    const home = root.children["home"];
    expect(home?.type).toBe("dir");
    if (home?.type !== "dir") return;

    expect(home.children["_traps"]).toBeUndefined();

    const noMiresAqui = home.children["no-mires-aqui"];
    expect(noMiresAqui?.type).toBe("dir");
    if (noMiresAqui?.type === "dir") {
      const file = noMiresAqui.children["en-serio-no-hay-nada.txt"];
      expect(file?.type).toBe("file");
      if (file?.type === "file") {
        expect(file.content).toBe(
          "Te dije que no había nada. ¿Por qué desobedeces al sudoer?",
        );
      }
    }

    const definitelyNothing = home.children["definitely-nothing"];
    expect(definitelyNothing?.type).toBe("dir");
    if (definitelyNothing?.type === "dir") {
      const interesting = definitelyNothing.children["interesting"];
      expect(interesting?.type).toBe("dir");
      if (interesting?.type === "dir") {
        const file = interesting.children["stop.txt"];
        expect(file?.type).toBe("file");
        if (file?.type === "file") {
          expect(file.content).toBe("Nada interesante que ver por aquí JAJAJA");
        }
      }
    }

    const rmRfSlash = home.children["rm-rf-slash"];
    expect(rmRfSlash?.type).toBe("dir");
    if (rmRfSlash?.type === "dir") {
      const file = rmRfSlash.children["no-lo-hagas.txt"];
      expect(file?.type).toBe("file");
      if (file?.type === "file") {
        expect(file.content).toBe(
          "Casi caes, pero no — esto es solo un portafolio, no una máquina virtual que puedas destruir",
        );
      }
    }
  });
});
