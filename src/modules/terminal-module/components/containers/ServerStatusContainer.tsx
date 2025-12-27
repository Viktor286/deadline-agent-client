import { useRef } from "react";
import { useTerminalStore } from "../../store/useTerminalStore";
import type { ServerStatusInfo } from "../presentational/ServerStatusView";
import { ServerStatusView } from "../presentational/ServerStatusView";

// Helper to compare server status arrays
function areServerStatusArraysEqual(
  a: ServerStatusInfo[],
  b: ServerStatusInfo[],
): boolean {
  if (a.length !== b.length) return false;

  for (let i = 0; i < a.length; i++) {
    const serverA = a[i];
    const serverB = b[i];
    if (
      serverA.id !== serverB.id ||
      serverA.name !== serverB.name ||
      serverA.status !== serverB.status ||
      serverA.color !== serverB.color ||
      serverA.sessionCount !== serverB.sessionCount
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Container component for server status
 * Connects to Zustand store and provides server connection status and session counts
 */
export function ServerStatusContainer() {
  const previousDataRef = useRef<ServerStatusInfo[]>([]);

  // Use a selector that caches results to prevent infinite loops
  const serverStatusData = useTerminalStore((state) => {
    const sessionCounts = new Map<string, number>();

    // Initialize counts for all servers
    state.servers.forEach((_server, serverId) => {
      sessionCounts.set(serverId, 0);
    });

    // Count sessions by extracting serverId from sessionId
    state.terminals.forEach((terminal) => {
      const serverId = terminal.sessionId.split(":")[0];
      if (serverId) {
        sessionCounts.set(serverId, (sessionCounts.get(serverId) || 0) + 1);
      }
    });

    // Map servers to ServerStatusInfo
    const serverList: ServerStatusInfo[] = Array.from(
      state.servers.values(),
    ).map((server) => ({
      id: server.id,
      name: server.name,
      status: server.status,
      color: server.color,
      sessionCount: sessionCounts.get(server.id) || 0,
    }));

    // Return cached value if data hasn't changed
    if (areServerStatusArraysEqual(previousDataRef.current, serverList)) {
      return previousDataRef.current;
    }

    previousDataRef.current = serverList;
    return serverList;
  });

  return <ServerStatusView servers={serverStatusData} />;
}
