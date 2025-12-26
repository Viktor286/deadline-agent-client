import { useEffect } from "react";
import "@xterm/xterm/css/xterm.css";
import { useTerminalStore } from "../store/useTerminalStore";

/**
 * Terminal hook - Attach/Detach pattern
 * Delegates terminal lifecycle to the global store
 * React components only provide DOM containers
 */
export function useTerminal(
  containerRef: React.RefObject<HTMLDivElement>,
  sessionId: string,
): void {
  const { attachTerminal, detachTerminal } = useTerminalStore();

  useEffect(() => {
    if (containerRef.current) {
      attachTerminal(sessionId, containerRef.current);
    }

    return () => {
      detachTerminal(sessionId);
    };
  }, [sessionId, attachTerminal, detachTerminal, containerRef.current]);
}
