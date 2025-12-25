import { type FormEvent, useState } from "react";
import type { TerminalTheme } from "../types/messages";

interface TerminalState {
  sessionId: string;
  command: string;
  pid: number;
}

interface SessionControlsProps {
  terminals: TerminalState[];
  onCreateSession: (
    command: string,
    args?: string[],
    sessionName?: string,
    cwd?: string,
    theme?: TerminalTheme,
  ) => void;
  onDestroySession: (sessionId: string) => void;
}

interface SessionPreset {
  id: string;
  label: string;
  command: string;
  args: string[];
  sessionName?: string;
  theme?: TerminalTheme;
  cwd?: string; // target folder path
}

const SESSION_PRESETS: SessionPreset[] = [
  {
    id: "claude",
    label: "Claude",
    command: "claude",
    args: ["--debug", "--verbose"],
    sessionName: "claude-debug",
    cwd: "/Users/viktor286/Dev/Projects/test",
    theme: {
      background: "#1a1b26",
      foreground: "#c0caf5",
      cursor: "#c0caf5",
      black: "#15161e",
      red: "#f7768e",
      green: "#9ece6a",
      yellow: "#e0af68",
      blue: "#7aa2f7",
      magenta: "#bb9af7",
      cyan: "#7dcfff",
      white: "#a9b1d6",
      brightBlack: "#414868",
      brightRed: "#f7768e",
      brightGreen: "#9ece6a",
      brightYellow: "#e0af68",
      brightBlue: "#7aa2f7",
      brightMagenta: "#bb9af7",
      brightCyan: "#7dcfff",
      brightWhite: "#c0caf5",
    },
  },
  {
    id: "gemini",
    label: "Gemini",
    command: "gemini",
    args: ["--debug"],
    sessionName: "gemini-debug",
    cwd: "/Users/viktor286/Dev/Projects/test",
    theme: {
      background: "#0d1117",
      foreground: "#c9d1d9",
      cursor: "#58a6ff",
      black: "#484f58",
      red: "#ff7b72",
      green: "#3fb950",
      yellow: "#d29922",
      blue: "#58a6ff",
      magenta: "#bc8cff",
      cyan: "#39c5cf",
      white: "#b1bac4",
      brightBlack: "#6e7681",
      brightRed: "#ffa198",
      brightGreen: "#56d364",
      brightYellow: "#e3b341",
      brightBlue: "#79c0ff",
      brightMagenta: "#d2a8ff",
      brightCyan: "#56d4dd",
      brightWhite: "#f0f6fc",
    },
  },
  {
    id: "opencode",
    label: "OpenCode",
    command: "opencode",
    args: ["--log-level=DEBUG"],
    sessionName: "opencode-debug",
    cwd: "/Users/viktor286/Dev/Projects/test",
    theme: {
      background: "#282a36",
      foreground: "#f8f8f2",
      cursor: "#f8f8f2",
      black: "#21222c",
      red: "#ff5555",
      green: "#50fa7b",
      yellow: "#f1fa8c",
      blue: "#bd93f9",
      magenta: "#ff79c6",
      cyan: "#8be9fd",
      white: "#f8f8f2",
      brightBlack: "#6272a4",
      brightRed: "#ff6e6e",
      brightGreen: "#69ff94",
      brightYellow: "#ffffa5",
      brightBlue: "#d6acff",
      brightMagenta: "#ff92df",
      brightCyan: "#a4ffff",
      brightWhite: "#ffffff",
    },
  },
];

/**
 * Session Controls Component
 *
 * Provides UI for manual session management:
 * - Form to create new sessions
 * - List of active sessions with destroy buttons
 *
 * Follows Interface Segregation Principle by accepting only needed callbacks.
 */
export function SessionControls({
  terminals,
  onCreateSession,
  onDestroySession,
}: SessionControlsProps) {
  const [command, setCommand] = useState("opencode");
  const [args, setArgs] = useState("");
  const [sessionName, setSessionName] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!command.trim()) {
      alert("Command is required");
      return;
    }

    const parsedArgs = args.trim()
      ? args.split(" ").filter(Boolean)
      : undefined;
    const finalSessionName = sessionName.trim() || undefined;

    onCreateSession(command.trim(), parsedArgs, finalSessionName);

    // Reset form
    setCommand("");
    setArgs("");
    setSessionName("");
  };

  const handlePresetClick = (preset: SessionPreset) => {
    onCreateSession(
      preset.command,
      preset.args,
      preset.sessionName,
      preset.cwd,
      preset.theme,
    );
  };

  return (
    <div className="session-controls">
      {/* Preset Buttons */}
      <div className="session-presets">
        <div className="presets-label">Quick Presets:</div>
        <div className="presets-buttons">
          {SESSION_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handlePresetClick(preset)}
              className="btn btn-preset"
              title={`${preset.command} ${preset.args.join(" ")}`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Manual Session Form */}
      <form className="create-session-form" onSubmit={handleSubmit}>
        <div className="form-row">
          <input
            type="text"
            placeholder="Command (e.g., gemini, bash, python)"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            className="form-input"
          />
          <input
            type="text"
            placeholder="Args (optional, space-separated)"
            value={args}
            onChange={(e) => setArgs(e.target.value)}
            className="form-input"
          />
          <input
            type="text"
            placeholder="Session Name (optional)"
            value={sessionName}
            onChange={(e) => setSessionName(e.target.value)}
            className="form-input"
          />
          <button type="submit" className="btn btn-create">
            Create Session
          </button>
        </div>
      </form>

      <div className="active-sessions">
        <h4>Active Sessions ({terminals.length})</h4>
        {terminals.length === 0 ? (
          <p className="no-sessions-message">
            No active sessions. Create one to get started.
          </p>
        ) : (
          <ul className="sessions-list">
            {terminals.map((terminal) => (
              <li key={terminal.sessionId} className="session-item">
                <div className="session-info">
                  <span className="session-id">{terminal.sessionId}</span>
                  <span className="session-command">{terminal.command}</span>
                  <span className="session-pid">PID: {terminal.pid}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onDestroySession(terminal.sessionId)}
                  className="btn btn-destroy"
                  title={`Destroy ${terminal.sessionId}`}
                >
                  Destroy
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
