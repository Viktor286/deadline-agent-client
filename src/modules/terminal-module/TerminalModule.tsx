import { useCallback, useEffect } from "react";
import { useShallow } from "zustand/react/shallow";
import { SessionControlsContainer } from "./components/containers/SessionControlsContainer";
import { PromptArea } from "./components/PromptArea";
import { TerminalHiddenPool } from "./components/TerminalHiddenPool";
import { TerminalsContainer } from "./components/TerminalsContainer";
import { useTerminalStore } from "./store/useTerminalStore";
import type { ServerConfig, TerminalTheme } from "./types/messages";
import { parseEscapeSequences } from "./utils/escapeSequences";
import "./styles/terminal-module.css";

export interface TerminalModuleProps {
  /**
   * Multi-server configuration (array of server configs)
   * Use this for connecting to multiple servers simultaneously
   */
  servers?: ServerConfig[];

  /**
   * Single WebSocket server URL (e.g., "ws://localhost:3001/ws")
   * @deprecated Use `servers` for multi-server support
   * Kept for backward compatibility
   */
  wsUrl?: string;

  /**
   * Subtask ID for terminal isolation - each subtask gets its own set of terminals
   */
  subtaskId: string;

  /**
   * Optional: Show/hide header with connection status
   * @default true
   */
  showHeader?: boolean;

  /**
   * Optional: Show/hide session controls
   * @default true
   */
  showSessionControls?: boolean;

  /**
   * Optional: Show/hide prompt area for broadcast input
   * @default true
   */
  showPromptArea?: boolean;

  /**
   * Optional: Custom class name for the container
   */
  className?: string;

  /**
   * Optional: Callback when connection status changes
   */
  onConnectionStatusChange?: (status: string) => void;

  /**
   * Optional: Callback when a session is created
   */
  onSessionCreated?: (sessionId: string, command: string, pid: number) => void;

  /**
   * Optional: Callback when a session is destroyed
   */
  onSessionDestroyed?: (sessionId: string, reason: string) => void;
}

/**
 * TerminalModule - Self-contained terminal management component
 *
 * A pluggable React component for managing multiple PTY terminal sessions
 * with WebSocket communication. Can be easily integrated into any React application.
 *
 * @example
 * ```tsx
 * import { TerminalModule } from './terminal-module';
 *
 * function App() {
 *   return (
 *     <TerminalModule
 *       wsUrl="ws://localhost:3001/ws"
 *       onConnectionStatusChange={(status) => console.log('Status:', status)}
 *     />
 *   );
 * }
 * ```
 */
export function TerminalModule({
  servers,
  wsUrl,
  subtaskId,
  showHeader: _showHeader = true,
  showSessionControls = true,
  showPromptArea = true,
  className = "",
  onConnectionStatusChange,
}: TerminalModuleProps) {
  // Validate props: must have either servers or wsUrl
  if (!servers && !wsUrl) {
    throw new Error("TerminalModule requires either 'servers' or 'wsUrl' prop");
  }

  // Convert wsUrl to ServerConfig for backward compatibility
  const serverConfigs: ServerConfig[] =
    servers ||
    (wsUrl
      ? [
          {
            id: "default",
            name: "Server",
            url: wsUrl,
            isDefault: true,
          },
        ]
      : []);

  const {
    initServers,
    initWebSocket,
    sendMessage,
    connectionStatus,
    defaultServerId,
    refreshSessions,
  } = useTerminalStore(
    useShallow((state) => ({
      initServers: state.initServers,
      initWebSocket: state.initWebSocket,
      sendMessage: state.sendMessage,
      connectionStatus: state.connectionStatus,
      defaultServerId: state.defaultServerId,
      refreshSessions: state.refreshSessions,
    })),
  );

  // Get terminals filtered for this subtask (subscribes to store changes)
  const terminalsForThisSubtask = useTerminalStore(
    useShallow((state) => state.getTerminalsForSubtask(subtaskId)),
  );

  // Initialize server connections
  // For multi-server mode: initServers
  // For single-server mode (backward compat): initWebSocket
  useEffect(() => {
    if (servers) {
      initServers(serverConfigs);
    } else if (wsUrl) {
      initWebSocket(wsUrl);
    }
  }, [servers, wsUrl, initServers, initWebSocket, serverConfigs]);

  // Ensure we are synced with server state whenever the subtask changes.
  // This handles cases where the component stays mounted but the task changes,
  // or when navigating back to a task where sessions might exist on the server.
  // biome-ignore lint/correctness/useExhaustiveDependencies: We explicitly want to re-sync when subtaskId changes
  useEffect(() => {
    refreshSessions();
  }, [subtaskId, refreshSessions]);

  // Notify parent component of status changes
  useEffect(() => {
    if (onConnectionStatusChange) {
      onConnectionStatusChange(connectionStatus);
    }
  }, [connectionStatus, onConnectionStatusChange]);

  /**
   * Create a new session
   * Namespaces sessionName appropriately based on single/multi-server mode
   */
  const handleCreateSession = useCallback(
    (
      command: string,
      args?: string[],
      sessionName?: string,
      cwd?: string,
      theme?: TerminalTheme,
      serverId?: string,
    ) => {
      const baseName = sessionName?.trim() || "";
      let namespacedSessionName: string;

      // Multi-server mode: use "serverId:subtaskId:sessionName" format
      if (serverConfigs.length > 0) {
        const targetServerId = serverId || defaultServerId || "default";
        namespacedSessionName = baseName
          ? `${targetServerId}:${subtaskId}:${baseName}`
          : `${targetServerId}:${subtaskId}:`;
      }
      // Single-server mode: use "subtaskId:sessionName" format (backward compatible)
      else {
        namespacedSessionName = baseName
          ? `${subtaskId}:${baseName}`
          : `${subtaskId}:`;
      }

      sendMessage({
        type: "create_session",
        command,
        args,
        sessionName: namespacedSessionName,
        cwd,
        theme,
      });
    },
    [sendMessage, subtaskId, defaultServerId, serverConfigs],
  );

  /**
   * Destroy an existing session
   */
  const handleDestroySession = useCallback(
    (sessionId: string) => {
      sendMessage({ type: "destroy_session", sessionId });
    },
    [sendMessage],
  );

  /**
   * Handle broadcast input from PromptArea
   * Broadcasts to all terminals in THIS subtask only
   */
  const handleBroadcastSend = useCallback(
    (text: string, withEnter: boolean) => {
      const parsed = parseEscapeSequences(text);

      // Get terminals for this subtask and send to each
      terminalsForThisSubtask.forEach((terminal) => {
        sendMessage({
          type: "prompt",
          text: parsed,
          target: terminal.sessionId,
        });
        if (withEnter) {
          // Small delay to ensure text is processed before Enter
          setTimeout(() => {
            sendMessage({
              type: "prompt",
              text: "\r",
              target: terminal.sessionId,
            });
          }, 100);
        }
      });
    },
    [sendMessage, terminalsForThisSubtask],
  );

  return (
    <div
      className={`terminal-module ${className}`}
      data-testid="terminal-container"
    >
      <div className="text-center text-sm text-gray-400">
        {connectionStatus}
      </div>

      {showSessionControls && (
        <SessionControlsContainer
          subtaskId={subtaskId}
          servers={serverConfigs}
          onCreateSession={handleCreateSession}
          onDestroySession={handleDestroySession}
        />
      )}

      {showPromptArea && <PromptArea onSend={handleBroadcastSend} />}

      <TerminalsContainer subtaskId={subtaskId} />

      {/* Hidden pool for keeping inactive terminals attached to DOM */}
      <TerminalHiddenPool />
    </div>
  );
}

export default TerminalModule;
