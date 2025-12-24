import { useCallback } from "react";
import { Header } from "./components/Header";
import { PromptArea } from "./components/PromptArea";
import { SessionControls } from "./components/SessionControls";
import { TerminalsContainer } from "./components/TerminalsContainer";
import { useDebugLogger } from "./hooks/useDebugLogger";
import { useSessionManager } from "./hooks/useSessionManager";
import { useWebSocket } from "./hooks/useWebSocket";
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
  showHeader = true,
  showSessionControls = true,
  showPromptArea = true,
  className = "",
  onConnectionStatusChange,
}: TerminalModuleProps) {
  const { logUI } = useDebugLogger();

  // Session state management (handles state and message routing)
  const { terminals, handleMessage, setTerminalRef } = useSessionManager(logUI);

  // WebSocket communication (handles network layer)
  const { status, send } = useWebSocket(wsUrl, handleMessage);

  // Notify parent component of status changes
  if (onConnectionStatusChange) {
    onConnectionStatusChange(status);
  }

  /**
   * Create a new session
   */
  const handleCreateSession = useCallback(
    (command: string, args?: string[], sessionName?: string) => {
      send({ type: "create_session", command, args, sessionName });
    },
    [send],
  );

  /**
   * Destroy an existing session
   */
  const handleDestroySession = useCallback(
    (sessionId: string) => {
      send({ type: "destroy_session", sessionId });
    },
    [send],
  );

  /**
   * Handle terminal input (send to specific session)
   */
  const handleTerminalData = useCallback(
    (sessionId: string, data: string) => {
      send({ type: "prompt", text: data, target: sessionId });
    },
    [send],
  );

  /**
   * Handle broadcast input from PromptArea
   * Parses escape sequences and optionally adds Enter key
   */
  const handleBroadcastSend = useCallback(
    (text: string, withEnter: boolean) => {
      const parsed = parseEscapeSequences(text);
      send({ type: "prompt", text: parsed });
      if (withEnter) {
        // Small delay to ensure text is processed before Enter
        setTimeout(() => {
          send({ type: "prompt", text: "\r" });
        }, 100);
      }
    },
    [send],
  );

  return (
    <div className={`terminal-module ${className}`}>
      <div className="text-center text-sm text-gray-400">{status}</div>

      {showSessionControls && (
        <SessionControls
          terminals={terminals}
          onCreateSession={handleCreateSession}
          onDestroySession={handleDestroySession}
        />
      )}

      {showPromptArea && <PromptArea onSend={handleBroadcastSend} />}

      <TerminalsContainer
        terminals={terminals}
        onTerminalData={handleTerminalData}
        onTerminalRef={setTerminalRef}
        send={send}
      />
    </div>
  );
}

export default TerminalModule;
