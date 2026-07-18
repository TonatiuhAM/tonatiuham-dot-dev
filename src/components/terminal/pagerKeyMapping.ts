// Pure keydown-key → pager scroll-action mapping — no DOM, no React. Keys are
// exact KeyboardEvent.key string values, matching the navigation table in
// Especificaciones/diseno-general.md's "Pager tipo less" section.
export type PagerAction =
  | "line-down"
  | "line-up"
  | "page-down"
  | "page-up"
  | "top"
  | "bottom"
  | "close";

export function mapKeyToPagerAction(key: string): PagerAction | null {
  switch (key) {
    case "j":
    case "ArrowDown":
      return "line-down";
    case "k":
    case "ArrowUp":
      return "line-up";
    case " ":
    case "PageDown":
      return "page-down";
    case "b":
    case "PageUp":
      return "page-up";
    case "g":
      return "top";
    case "G":
      return "bottom";
    case "q":
    case "Escape":
      return "close";
    default:
      return null;
  }
}
