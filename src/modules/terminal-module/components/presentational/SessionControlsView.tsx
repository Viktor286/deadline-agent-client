import type { FormEvent } from "react";
import { useState } from "react";
import type { SessionPreset } from "../../constants/sessionPresets";
import type { ServerConfig, TerminalTheme } from "../../types/messages";
import { ServerSelectorView } from "./ServerSelectorView";

interface TerminalState {
  sessionId: string;
  command: string;
  pid: number;
}

export interface SessionControlsViewProps {
  // Data
  servers: ServerConfig[];
  terminals: TerminalState[];
  presets: SessionPreset[];
  themeOptions: Record<string, TerminalTheme>;

  // Form state
  command: string;
  args: string;
  sessionName: string;
  cwd: string;
  selectedServerId: string;
  selectedTheme: string;

  // Callbacks
  onCommandChange: (value: string) => void;
  onArgsChange: (value: string) => void;
  onSessionNameChange: (value: string) => void;
  onCwdChange: (value: string) => void;
  onServerChange: (serverId: string) => void;
  onThemeChange: (theme: string) => void;
  onSubmit: (e: FormEvent) => void;
  onPresetClick: (preset: SessionPreset) => void;
  onDestroySession: (sessionId: string) => void;
}

/**
 * Pure presentational component for session controls
 * No business logic or store access - all data via props
 */
export function SessionControlsView({
  servers,
  terminals,
  presets,
  themeOptions,
  command,
  args,
  sessionName,
  cwd,
  selectedServerId,
  selectedTheme,
  onCommandChange,
  onArgsChange,
  onSessionNameChange,
  onCwdChange,
  onServerChange,
  onThemeChange,
  onSubmit,
  onPresetClick,
  onDestroySession,
}: SessionControlsViewProps) {
  const [isFormCollapsed, setIsFormCollapsed] = useState(true);
  const [isSessionsCollapsed, setIsSessionsCollapsed] = useState(true);

  return (
    <div className="session-controls">
      {/* Preset Buttons */}
      <div className="session-presets">
        <div className="presets-buttons">
          {presets.map((preset) => {
            // Find server info for this preset
            const presetServer = preset.serverUrl
              ? servers.find((s) => s.url === preset.serverUrl)
              : null;

            const title = [
              `Command: ${preset.command} ${preset.args.join(" ")}`,
              preset.cwd ? `CWD: ${preset.cwd}` : "",
              presetServer
                ? `Server: ${presetServer.name} (${presetServer.url})`
                : "Server: Use selected",
            ]
              .filter(Boolean)
              .join("\n");

            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onPresetClick(preset)}
                className="btn btn-preset"
                title={title}
              >
                {preset.label}
                {presetServer && (
                  <span
                    className="preset-server-badge"
                    style={{ backgroundColor: presetServer.color || "#6b7280" }}
                  >
                    {presetServer.name}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Sessions */}
      <div className="active-sessions-section">
        <div className="section-header" onClick={() => setIsSessionsCollapsed(!isSessionsCollapsed)}>
          <h4>
            Active Sessions ({terminals.length}) {isSessionsCollapsed ? '▶' : '▼'}
          </h4>
        </div>

        {!isSessionsCollapsed && (
          <div className="active-sessions">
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
        )}
      </div>

      {/* Manual Session Form */}
      <div className="create-session-section">
        <div className="section-header" onClick={() => setIsFormCollapsed(!isFormCollapsed)}>
          <h4>
            Create Session {isFormCollapsed ? '▶' : '▼'}
          </h4>
        </div>

        {!isFormCollapsed && (
          <form className="create-session-form" onSubmit={onSubmit}>
            <div className="form-row" style={{ marginBottom: '0.5rem' }}>
              <ServerSelectorView
                servers={servers}
                selectedServerId={selectedServerId}
                onServerChange={onServerChange}
              />
              <input
                type="text"
                placeholder="CWD (optional)"
                value={cwd}
                onChange={(e) => onCwdChange(e.target.value)}
                className="form-input"
                style={{ flexGrow: 1 }}
              />
              <button type="submit" className="btn btn-create">
                Create Session
              </button>
            </div>
            <div className="form-row">
              <input
                type="text"
                placeholder="Command (e.g., gemini, bash, python)"
                value={command}
                onChange={(e) => onCommandChange(e.target.value)}
                className="form-input"
              />
              <input
                type="text"
                placeholder="Args (optional, space-separated)"
                value={args}
                onChange={(e) => onArgsChange(e.target.value)}
                className="form-input"
              />
              <input
                type="text"
                placeholder="Session Name (optional)"
                value={sessionName}
                onChange={(e) => onSessionNameChange(e.target.value)}
                className="form-input"
              />
              <div className="theme-selector">
                <label htmlFor="theme-override" className="theme-label">
                  Theme:
                </label>
                <select
                  id="theme-override"
                  value={selectedTheme}
                  onChange={(e) => onThemeChange(e.target.value)}
                  className="theme-select"
                >
                  <option value="default">Default (per preset)</option>
                  {Object.keys(themeOptions).map((themeName) => (
                    <option key={themeName} value={themeName}>
                      {themeName}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
