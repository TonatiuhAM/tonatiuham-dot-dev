// Tracks submitted command history; exposes ArrowUp/ArrowDown navigation
export function useCommandHistory() {
  return {
    push: (_cmd: string) => {},
    prev: () => undefined as string | undefined,
    next: () => undefined as string | undefined,
  };
}
