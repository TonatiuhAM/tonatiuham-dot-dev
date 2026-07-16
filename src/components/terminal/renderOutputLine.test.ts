import { describe, expect, it } from "vitest";
import { renderOutputLine } from "./renderOutputLine";

describe("renderOutputLine", () => {
  it("returns a single plain-string segment for text with no URL", () => {
    const result = renderOutputLine("hello world");
    expect(result).toEqual(["hello world"]);
  });

  it("splits a bare https:// URL into an <a> element with correct props", () => {
    const result = renderOutputLine("visit https://tonatiuham.dev now");
    const link = result.find(
      (node): node is React.ReactElement => typeof node === "object" && node !== null,
    );
    expect(link).toBeDefined();
    // @ts-expect-error - narrowing via runtime shape check above
    expect(link.type).toBe("a");
    // @ts-expect-error - narrowing via runtime shape check above
    expect(link.props.href).toBe("https://tonatiuham.dev");
    // @ts-expect-error - narrowing via runtime shape check above
    expect(link.props.target).toBe("_blank");
    // @ts-expect-error - narrowing via runtime shape check above
    expect(link.props.rel).toBe("noopener noreferrer");
  });

  it("renders [label](url) markdown-style links with the label as visible text", () => {
    const result = renderOutputLine("see [my repo](https://github.com/tonatiuham/portfolio)");
    const link = result.find(
      (node): node is React.ReactElement => typeof node === "object" && node !== null,
    );
    expect(link).toBeDefined();
    // @ts-expect-error - narrowing via runtime shape check above
    expect(link.type).toBe("a");
    // @ts-expect-error - narrowing via runtime shape check above
    expect(link.props.href).toBe("https://github.com/tonatiuham/portfolio");
    // @ts-expect-error - narrowing via runtime shape check above
    expect(link.props.children).toBe("my repo");
    // @ts-expect-error - narrowing via runtime shape check above
    expect(link.props.target).toBe("_blank");
    // @ts-expect-error - narrowing via runtime shape check above
    expect(link.props.rel).toBe("noopener noreferrer");
  });

  it("does not double-link a URL already inside a markdown link", () => {
    const result = renderOutputLine("[repo](https://github.com/tonatiuham/portfolio)");
    const links = result.filter(
      (node): node is React.ReactElement => typeof node === "object" && node !== null,
    );
    expect(links).toHaveLength(1);
    // @ts-expect-error - narrowing via runtime shape check above
    expect(links[0].props.children).toBe("repo");
  });

  it("handles a mixed string with both a bare URL and a markdown link", () => {
    const result = renderOutputLine(
      "raw: https://example.com and labeled: [gh](https://github.com/tonatiuham)",
    );
    const links = result.filter(
      (node): node is React.ReactElement => typeof node === "object" && node !== null,
    );
    expect(links).toHaveLength(2);
    const hrefs = links.map((l) => l.props.href);
    expect(hrefs).toContain("https://example.com");
    expect(hrefs).toContain("https://github.com/tonatiuham");
    for (const link of links) {
      expect(link.props.target).toBe("_blank");
      expect(link.props.rel).toBe("noopener noreferrer");
    }
  });

  it("every generated link carries the terminal-link className", () => {
    const result = renderOutputLine("https://tonatiuham.dev");
    const link = result.find(
      (node): node is React.ReactElement => typeof node === "object" && node !== null,
    );
    // @ts-expect-error - narrowing via runtime shape check above
    expect(link.props.className).toBe("terminal-link");
  });
});
