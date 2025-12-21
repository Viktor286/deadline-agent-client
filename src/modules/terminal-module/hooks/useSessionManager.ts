import { useCallback, useRef, useState } from "react";
import type { ServerMessage } from "../types/messages";
import type { TerminalHandle } from "./useTerminal";

interface TerminalState {
  sessionId: string;
  command: string;
  pid: number;
}

interface SessionManagerReturn {
  terminals: TerminalState[];
  handleMessage: (msg: ServerMessage) => void;
  setTerminalRef: (sessionId: string, handle: TerminalHandle | null) => void;
}

/**
 * Session Manager Hook
 *
 * Encapsulates session state management and message routing logic.
 * Follows Single Responsibility Principle by managing only session-related concerns.
 * Does NOT handle WebSocket communication - that's delegated to the caller.
 */
export function useSessionManager(
  logUI: (level: string, message: string) => void,
): SessionManagerReturn {
  const [terminals, setTerminals] = useState<TerminalState[]>([]);
  const terminalRefs = useRef<Map<string, TerminalHandle>>(new Map());

  /**
   * Handle incoming server messages
   * Routes messages to appropriate terminal or updates session state
   */
  const handleMessage = useCallback(
    (msg: ServerMessage) => {
      switch (msg.type) {
        case "output": {
          const termRef = terminalRefs.current.get(msg.source);
          if (termRef) {
            termRef.write(msg.text);
          } else {
            logUI("warn", `Output for unknown session: ${msg.source}`);
          }
          break;
        }

        case "session_created": {
          setTerminals((prev) => [
            ...prev,
            {
              sessionId: msg.sessionId,
              command: msg.command,
              pid: msg.pid,
            },
          ]);
          logUI("info", `Session created: ${msg.sessionId}`);
          break;
        }

        case "session_destroyed": {
          setTerminals((prev) =>
            prev.filter((t) => t.sessionId !== msg.sessionId),
          );
          terminalRefs.current.delete(msg.sessionId);
          logUI("info", `Session destroyed: ${msg.sessionId} (${msg.reason})`);
          break;
        }

        case "info": {
          const infoMsg = "\x1b[36m[INFO] " + msg.text + "\x1b[0m";
          logUI("info.broadcast", msg.text);
          terminalRefs.current.forEach((ref) => {
            ref.write(infoMsg + "\r\n");
          });
          break;
        }

        case "error": {
          const errorMsg = "\x1b[31m[ERROR] " + msg.text + "\x1b[0m";
          logUI("error.broadcast", msg.text);
          terminalRefs.current.forEach((ref) => {
            ref.write(errorMsg + "\r\n");
          });
          break;
        }
      }
    },
    [logUI],
  );

  /**
   * Register/unregister terminal ref for a session
   */
  const setTerminalRef = useCallback(
    (sessionId: string, handle: TerminalHandle | null) => {
      if (handle) {
        terminalRefs.current.set(sessionId, handle);
      } else {
        terminalRefs.current.delete(sessionId);
      }
    },
    [],
  );

  return {
    terminals,
    handleMessage,
    setTerminalRef,
  };
}
