import {
  DRACULA,
  GITHUB_DARK,
  MONOKAI_PRO,
  NORD,
  SOLARIZED_DARK,
  TOKYO_NIGHT,
} from "../themes";
import type { TerminalTheme } from "../types/messages";

export interface SessionPreset {
  id: string;
  label: string;
  command: string;
  args: string[];
  sessionName?: string;
  theme?: TerminalTheme;
  cwd?: string;
  serverUrl?: string; // Target server URL/address for this preset
}

export const THEME_OPTIONS: Record<string, TerminalTheme> = {
  "Tokyo Night": TOKYO_NIGHT,
  "GitHub Dark": GITHUB_DARK,
  Dracula: DRACULA,
  "Monokai Pro": MONOKAI_PRO,
  Nord: NORD,
  "Solarized Dark": SOLARIZED_DARK,
};

export const SESSION_PRESETS: SessionPreset[] = [
  {
    id: "claude",
    label: "Claude",
    command: "claude",
    args: ["--debug", "--verbose"],
    sessionName: "claude-debug",
    cwd: "/Users/viktor286/Dev/Projects/test",
    theme: TOKYO_NIGHT,
    serverUrl: "ws://localhost:3001/ws", // Run on Server A
  },
  {
    id: "gemini",
    label: "Gemini",
    command: "gemini",
    args: ["--debug"],
    sessionName: "gemini-debug",
    cwd: "/Users/viktor286/Dev/Projects/test",
    theme: GITHUB_DARK,
    serverUrl: "ws://localhost:3002/ws", // Run on Server B
  },
  {
    id: "opencode",
    label: "OpenCode",
    command: "opencode",
    args: ["--log-level=DEBUG"],
    sessionName: "opencode-debug",
    cwd: "/Users/viktor286/Dev/Projects/test",
    theme: DRACULA,
    serverUrl: "ws://localhost:3003/ws", // Run on Server C
  },
];
