import { useEffect, useRef } from "react";
import { useShallow } from "zustand/react/shallow";
import { useTerminalResize } from "../../hooks/useTerminalResize";
import { useTerminalStore } from "../../store/useTerminalStore";
import { getServerIdFromSession } from "../../utils/sessionId";
import { TerminalHeaderView } from "../presentational/TerminalHeaderView";

interface TerminalContainerProps {
  sessionId: string;
}

/**
 * Container component for terminal
 * Handles lifecycle management and connects to Zustand store
 */
export function TerminalContainer({ sessionId }: TerminalContainerProps) {
  // Extract serverId using utility
  const serverId = getServerIdFromSession(sessionId);

  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Connect to store
  const { serverConfig, attachTerminal, detachTerminal } = useTerminalStore(
    useShallow((state) => {
      // Resolve effective server ID (handle "default" -> defaultServerId)
      let effectiveServerId = serverId;
      if (effectiveServerId === "default" && state.defaultServerId) {
        effectiveServerId = state.defaultServerId;
      }

      return {
        serverConfig: state.servers.get(effectiveServerId),
        attachTerminal: state.attachTerminal,
        detachTerminal: state.detachTerminal,
      };
    }),
  );

  // Terminal resize handle
  const { handleMouseDown, isResizing } = useTerminalResize(
    wrapperRef as React.RefObject<HTMLDivElement>,
    sessionId,
    200,
    100,
  );

  // Lifecycle: attach terminal when mounted, detach when unmounted
  useEffect(() => {
    if (containerRef.current) {
      attachTerminal(sessionId, containerRef.current);
    }
    return () => {
      detachTerminal(sessionId);
    };
  }, [sessionId, attachTerminal, detachTerminal]);

  // Handle refresh (re-attach)
  const handleRefresh = () => {
    if (containerRef.current) {
      detachTerminal(sessionId);
      // Small delay before re-attaching
      setTimeout(() => {
        if (containerRef.current) {
          attachTerminal(sessionId, containerRef.current);
        }
      }, 100);
    }
  };

  return (
    <div
      className={`terminal-wrapper ${isResizing ? "resizing" : ""}`}
      ref={wrapperRef}
    >
      {/* Terminal Header with server badge */}
      <TerminalHeaderView
        sessionId={sessionId}
        serverName={serverConfig?.name || serverId}
        serverColor={serverConfig?.color}
        onRefresh={handleRefresh}
      />

      {/* Terminal container */}
      <div className="terminal" ref={containerRef} />

      {/* Resize handle */}
      <button
        type="button"
        className="terminal-resize-handle"
        onMouseDown={handleMouseDown}
        title="Drag to resize"
        aria-label="Resize terminal"
      />
    </div>
  );
}
