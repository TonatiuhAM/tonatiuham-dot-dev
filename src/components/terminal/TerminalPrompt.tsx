// Renders the prompt prefix (user@host:cwd$)
export default function TerminalPrompt({ cwd }: { cwd: string }) {
  return (
    <div className="terminal-prompt">
      <div className="terminal-prompt-line1">{`tonatiuham@portfolio:${cwd}`}</div>
      <div className="terminal-prompt-line2">{"❯ "}</div>
    </div>
  );
}
