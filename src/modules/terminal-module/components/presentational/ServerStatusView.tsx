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
 * IDE-style horizontal layout for status bar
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

  const getStatusIcon = (status: ConnectionStatus): string => {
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

  if (servers.length === 0) {
    return (
      <div className="flex items-center gap-2 text-gray-500">
        <span>No servers</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-4">
      {servers.map((server) => (
        <div
          key={server.id}
          className="flex items-center gap-1.5"
          title={`${server.name}: ${getStatusLabel(server.status)} - ${server.sessionCount} active ${server.sessionCount === 1 ? "session" : "sessions"}`}
        >
          {/* Status indicator with server color */}
          <span
            className="text-sm"
            style={{ color: getStatusColor(server.status) }}
          >
            {getStatusIcon(server.status)}
          </span>

          {/* Server name with color accent */}
          <span
            className="text-sm font-medium px-1.5 py-0.5 rounded"
            style={{
              backgroundColor: `${server.color || "#6b7280"}20`,
              color: server.color || "#6b7280",
            }}
          >
            {server.name}
          </span>

          {/* Session count badge */}
          {server.sessionCount > 0 && (
            <span
              className="text-sm px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300"
            >
              {server.sessionCount}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
