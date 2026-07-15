// Central hook: owns output lines, calls executor, exposes submit handler
export function useTerminal() {
  return {
    lines: [] as string[],
    submit: (_input: string) => {},
    clear: () => {},
  };
}
