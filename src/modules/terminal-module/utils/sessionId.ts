/**
 * Utilities for handling Terminal Session IDs
 *
 * Handles two formats:
 * 1. Multi-server (v2): "serverId:subtaskId:sessionName"
 * 2. Legacy (v1): "subtaskId:sessionName"
 */

export interface ParsedSessionId {
  serverId: string; // "default" for legacy
  subtaskId: string;
  localSessionId: string; // The specific name/id of the session
  isLegacy: boolean;
}

/**
 * Parse a raw session ID string into its components
 */
export function parseSessionId(fullId: string): ParsedSessionId {
  const parts = fullId.split(":");

  // Case 1: Multi-server format "server:task:name"
  if (parts.length >= 3) {
    return {
      serverId: parts[0],
      subtaskId: parts[1],
      localSessionId: parts.slice(2).join(":"), // Join rest in case name has colons
      isLegacy: false,
    };
  }

  // Case 2: Legacy format "task:name"
  if (parts.length === 2) {
    return {
      serverId: "default", // distinct ID for legacy/unclaimed sessions
      subtaskId: parts[0],
      localSessionId: parts[1],
      isLegacy: true,
    };
  }

  // Fallback / Invalid
  return {
    serverId: "unknown",
    subtaskId: "unknown",
    localSessionId: fullId,
    isLegacy: true,
  };
}

/**
 * Generate a consistent session ID
 */
export function createSessionId(
  serverId: string,
  subtaskId: string,
  sessionName?: string,
): string {
  // Sanitize inputs to avoid extra colons messing up parsing
  const cleanServer = serverId || "default";
  const cleanTask = subtaskId || "global";
  // Allow empty name (undefined/null/empty string) to indicate "auto-generate"
  // This results in a trailing colon (e.g. "server:task:"), which the server interprets as a request for a UUID
  const cleanName = sessionName || "";

  return `${cleanServer}:${cleanTask}:${cleanName}`;
}

/**
 * Check if a session belongs to a specific subtask
 */
export function isSessionForSubtask(
  fullId: string,
  subtaskId: string,
): boolean {
  const { subtaskId: id } = parseSessionId(fullId);
  return id === subtaskId;
}

/**
 * Get the display name for the server from an ID
 */
export function getServerIdFromSession(fullId: string): string {
  return parseSessionId(fullId).serverId;
}
