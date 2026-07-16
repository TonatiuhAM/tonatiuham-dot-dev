import { isValidElement, type ReactElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderOutputLine } from "./renderOutputLine";

interface AnchorProps {
  href: string;
  target: string;
  rel: string;
  className: string;
  children: ReactNode;
}

function findLinks(nodes: ReactNode[]): ReactElement<AnchorProps>[] {
  return nodes.filter((node): node is ReactElement<AnchorProps> => isValidElement(node));
}

describe("renderOutputLine", () => {
  it("renders an empty line as a zero-width-space strut so it keeps line height (WR-04 regression)", () => {
    // An empty children array would produce an empty <div> that real
    // browsers collapse to 0 height — blank lines inside man/help output
    // would visually disappear.
    const result = renderOutputLine("");
    expect(result).toEqual(["\u200B"]);
  });

  it("returns a single plain-string segment for text with no URL", () => {
    const result = renderOutputLine("hello world");
    expect(result).toEqual(["hello world"]);
  });

  it("splits a bare https:// URL into an <a> element with correct props", () => {
    const result = renderOutputLine("visit https://tonatiuham.dev now");
    const [link] = findLinks(result);
    expect(link).toBeDefined();
    expect(link.type).toBe("a");
    expect(link.props.href).toBe("https://tonatiuham.dev");
    expect(link.props.target).toBe("_blank");
    expect(link.props.rel).toBe("noopener noreferrer");
  });

  it("renders [label](url) markdown-style links with the label as visible text", () => {
    const result = renderOutputLine("see [my repo](https://github.com/tonatiuham/portfolio)");
    const [link] = findLinks(result);
    expect(link).toBeDefined();
    expect(link.type).toBe("a");
    expect(link.props.href).toBe("https://github.com/tonatiuham/portfolio");
    expect(link.props.children).toBe("my repo");
    expect(link.props.target).toBe("_blank");
    expect(link.props.rel).toBe("noopener noreferrer");
  });

  it("does not double-link a URL already inside a markdown link", () => {
    const result = renderOutputLine("[repo](https://github.com/tonatiuham/portfolio)");
    const links = findLinks(result);
    expect(links).toHaveLength(1);
    expect(links[0]?.props.children).toBe("repo");
  });

  it("handles a mixed string with both a bare URL and a markdown link", () => {
    const result = renderOutputLine(
      "raw: https://example.com and labeled: [gh](https://github.com/tonatiuham)",
    );
    const links = findLinks(result);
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
    const [link] = findLinks(result);
    expect(link?.props.className).toBe("terminal-link");
  });
});
