// Central command registry — import and register each command here
import type { Command } from "./types";

const registry = new Map<string, Command>();

export function register(command: Command): void {
  registry.set(command.name, command);
}

export function getCommand(name: string): Command | undefined {
  return registry.get(name);
}

export function getAllCommands(): Command[] {
  return Array.from(registry.values());
}
