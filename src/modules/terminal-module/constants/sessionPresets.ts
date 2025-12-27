import {
  DRACULA,
  GITHUB_DARK,
  MONOKAI_PRO,
  NORD,
  SOLARIZED_DARK,
  TOKYO_NIGHT,
} from "../themes";
import type { TerminalTheme } from "../types/messages";
import {
  SECONDARY_SERVER_CONFIG,
  TERMINAL_SERVER_CONFIG,
  TERTIARY_SERVER_CONFIG,
} from "@/config/server";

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
    id: "gemini",
    label: "Gemini",
    command: "gemini",
    args: ["--debug"],
    sessionName: "gemini-debug",
    cwd: "/Users/viktor286/Dev/Projects/test",
    theme: GITHUB_DARK,
    serverUrl: TERMINAL_SERVER_CONFIG.url,
  },
  {
    id: "claude",
    label: "Claude",
    command: "claude",
    args: ["--debug", "--verbose"],
    sessionName: "claude-debug",
    cwd: "/Users/victoranderson/Dev/Projects/test",
    theme: TOKYO_NIGHT,
    serverUrl: SECONDARY_SERVER_CONFIG.url,
  },
  {
    id: "opencode",
    label: "OpenCode",
    command: "opencode",
    args: ["--log-level=DEBUG"],
    sessionName: "opencode-debug",
    cwd: "/Users/viktor286/Dev/Projects/test",
    theme: DRACULA,
    serverUrl: TERTIARY_SERVER_CONFIG.url,
  },
];
