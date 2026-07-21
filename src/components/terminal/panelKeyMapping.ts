// Pure keydown-key → panel-action mapping — no DOM, no React. Mirrors
// pagerKeyMapping.ts's structural template but reduced to only the close
// case: the panel (cmatrix/tetris) has no scroll keys, unlike the pager
// (PANEL-05: q/Esc closes the focused panel; no other panel-specific keys
// exist per D-10).
export type PanelAction = "close";

export function mapKeyToPanelAction(key: string): PanelAction | null {
  switch (key) {
    case "q":
    case "Escape":
      return "close";
    default:
      return null;
  }
}
