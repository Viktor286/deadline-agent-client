import type { ServerConfig } from "../../types/messages";

export interface ServerSelectorViewProps {
  servers: ServerConfig[];
  selectedServerId: string;
  onServerChange: (serverId: string) => void;
  disabled?: boolean;
}

/**
 * Pure presentational component for server selection dropdown
 * Receives all data via props, no business logic or store access
 */
export function ServerSelectorView({
  servers,
  selectedServerId,
  onServerChange,
  disabled = false,
}: ServerSelectorViewProps) {
  return (
    <div className="server-selector">
      <label htmlFor="server-select" className="server-label">
        Server:
      </label>
      <select
        id="server-select"
        value={selectedServerId}
        onChange={(e) => onServerChange(e.target.value)}
        disabled={disabled}
        className="server-select"
      >
        {servers.map((server) => (
          <option key={server.id} value={server.id}>
            {server.name}
          </option>
        ))}
      </select>
    </div>
  );
}
