import { useCallback, useEffect } from "react";
import { useShallow } from "zustand/react/shallow";
import { PromptArea } from "./components/PromptArea";
import { SessionControls } from "./components/SessionControls";
import { TerminalsContainer } from "./components/TerminalsContainer";
import { useTerminalStore } from "./store/useTerminalStore";
import { parseEscapeSequences } from "./utils/escapeSequences";
import "./styles/terminal-module.css";

export interface TerminalModuleProps {
  /**
   * WebSocket server URL (e.g., "ws://localhost:3001/ws")
   */
  wsUrl: string;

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
  wsUrl,
  showHeader: _showHeader = true,
  showSessionControls = true,
  showPromptArea = true,
  className = "",
  onConnectionStatusChange,
}: TerminalModuleProps) {
  const { initWebSocket, closeWebSocket, sendMessage, connectionStatus } =
    useTerminalStore(
      useShallow((state) => ({
        initWebSocket: state.initWebSocket,
        closeWebSocket: state.closeWebSocket,
        sendMessage: state.sendMessage,
        connectionStatus: state.connectionStatus,
      })),
    );

  const terminalsArray = useTerminalStore(
    useShallow((state) => Array.from(state.terminals.values())),
  );

  // Initialize WebSocket connection
  useEffect(() => {
    initWebSocket(wsUrl);

    return () => {
      closeWebSocket();
    };
  }, [wsUrl, initWebSocket, closeWebSocket]);

  // Notify parent component of status changes
  useEffect(() => {
    if (onConnectionStatusChange) {
      onConnectionStatusChange(connectionStatus);
    }
  }, [connectionStatus, onConnectionStatusChange]);

  /**
   * Create a new session
   */
  const handleCreateSession = useCallback(
    (command: string, args?: string[], sessionName?: string) => {
      sendMessage({ type: "create_session", command, args, sessionName });
    },
    [sendMessage],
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
   * Parses escape sequences and optionally adds Enter key
   */
  const handleBroadcastSend = useCallback(
    (text: string, withEnter: boolean) => {
      const parsed = parseEscapeSequences(text);
      sendMessage({ type: "prompt", text: parsed });
      if (withEnter) {
        // Small delay to ensure text is processed before Enter
        setTimeout(() => {
          sendMessage({ type: "prompt", text: "\r" });
        }, 100);
      }
    },
    [sendMessage],
  );

  return (
    <div className={`terminal-module ${className}`}>
      <div className="text-center text-sm text-gray-400">
        {connectionStatus}
      </div>

      {showSessionControls && (
        <SessionControls
          terminals={terminalsArray}
          onCreateSession={handleCreateSession}
          onDestroySession={handleDestroySession}
        />
      )}

      {showPromptArea && <PromptArea onSend={handleBroadcastSend} />}

      <TerminalsContainer />
    </div>
  );
}

export default TerminalModule;
