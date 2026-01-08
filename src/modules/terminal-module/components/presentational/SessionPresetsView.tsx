import type { SessionPreset } from "../../constants/sessionPresets";
import type { ServerConfig } from "../../types/messages";

export interface SessionPresetsViewProps {
  presets: SessionPreset[];
  servers: ServerConfig[];
  onPresetClick: (preset: SessionPreset) => void;
}

/**
 * Pure presentational component for session presets
 * Displays preset buttons with server badges
 */
export function SessionPresetsView({
  presets,
  servers,
  onPresetClick,
}: SessionPresetsViewProps) {
  return (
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
  );
}
