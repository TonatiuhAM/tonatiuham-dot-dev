// Renders the two-line prompt shell (path line + `❯` line). The interactive
// content for line 2 (the live input, or nothing for a plain static prompt)
// is passed as `children` so this stays a pure layout wrapper — the same
// component composes both the always-visible live prompt (Terminal.tsx) and,
// via terminalReducer's buildPromptEchoLines, the plain-text shape every
// submitted command's scrollback echo mirrors.
import type { ReactNode } from "react";

export default function TerminalPrompt({ cwd, children }: { cwd: string; children?: ReactNode }) {
  return (
    <div className="terminal-prompt">
      <div className="terminal-prompt-line1">{`tonatiuham@portfolio:${cwd}`}</div>
      <div className="terminal-prompt-line2">
        <span className="terminal-prompt-symbol">{"❯ "}</span>
        {children}
      </div>
    </div>
  );
}
