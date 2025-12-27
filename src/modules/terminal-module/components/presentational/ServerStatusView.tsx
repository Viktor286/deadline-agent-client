import type { ConnectionStatus } from "../../types/messages";

export interface ServerStatusInfo {
  id: string;
  name: string;
  status: ConnectionStatus;
  color?: string;
  sessionCount: number;
}

export interface ServerStatusViewProps {
  servers: ServerStatusInfo[];
}

/**
 * Pure presentational component for server status indicators
 * Shows connection status and session count for each server
 */
export function ServerStatusView({ servers }: ServerStatusViewProps) {
  const getStatusColor = (status: ConnectionStatus): string => {
    switch (status) {
      case "connected":
        return "#10b981"; // green
      case "connecting":
        return "#f59e0b"; // amber
      case "disconnected":
        return "#6b7280"; // gray
      case "error":
        return "#ef4444"; // red
      default:
        return "#6b7280";
    }
  };

  const getStatusText = (status: ConnectionStatus): string => {
    switch (status) {
      case "connected":
        return "●";
      case "connecting":
        return "◐";
      case "disconnected":
        return "○";
      case "error":
        return "✕";
      default:
        return "○";
    }
  };

  const getStatusLabel = (status: ConnectionStatus): string => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  return (
    <div className="server-status-container">
      <h4 className="server-status-header">Server Status</h4>
      {servers.length === 0 ? (
        <div className="server-status-empty">
          No servers configured. Add servers via the <code>servers</code> prop.
        </div>
      ) : (
        <div className="server-status-list">
          {servers.map((server) => (
            <div key={server.id} className="server-status-item">
              {/* Status indicator dot */}
              <span
                className="server-status-dot"
                style={{ color: getStatusColor(server.status) }}
                title={getStatusLabel(server.status)}
              >
                {getStatusText(server.status)}
              </span>

              {/* Server name badge */}
              <span
                className="server-status-badge"
                style={{
                  backgroundColor: server.color || "#6b7280",
                }}
                title={server.name}
              >
                {server.name}
              </span>

              {/* Connection status text */}
              <span
                className="server-status-text"
                style={{ color: getStatusColor(server.status) }}
              >
                {getStatusLabel(server.status)}
              </span>

              {/* Session count */}
              <span className="server-session-count" title="Active sessions">
                {server.sessionCount}{" "}
                {server.sessionCount === 1 ? "session" : "sessions"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
