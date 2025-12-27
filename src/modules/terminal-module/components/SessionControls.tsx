import { type FormEvent, useState } from "react";
import {
  SESSION_PRESETS,
  type SessionPreset,
  THEME_OPTIONS,
} from "../constants/sessionPresets";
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
  const [themeOverride, setThemeOverride] = useState<string>("default");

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
    // Use theme override if selected, otherwise use preset's default theme
    const selectedTheme =
      themeOverride === "default" ? preset.theme : THEME_OPTIONS[themeOverride];

    onCreateSession(
      preset.command,
      preset.args,
      preset.sessionName,
      preset.cwd,
      selectedTheme,
    );
  };

  return (
    <div className="session-controls">
      {/* Preset Buttons */}
      <div className="session-presets">
        <div className="presets-header">
          <div className="presets-label">Quick Presets:</div>
          <div className="theme-selector">
            <label htmlFor="theme-override" className="theme-label">
              Theme:
            </label>
            <select
              id="theme-override"
              value={themeOverride}
              onChange={(e) => setThemeOverride(e.target.value)}
              className="theme-select"
            >
              <option value="default">Default (per preset)</option>
              {Object.keys(THEME_OPTIONS).map((themeName) => (
                <option key={themeName} value={themeName}>
                  {themeName}
                </option>
              ))}
            </select>
          </div>
        </div>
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
