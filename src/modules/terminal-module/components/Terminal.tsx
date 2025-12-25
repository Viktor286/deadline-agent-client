import { useRef } from "react";
import { useShallow } from "zustand/react/shallow";
import { useTerminal } from "../hooks/useTerminal";
import { useTerminalResize } from "../hooks/useTerminalResize";
import { useTerminalStore } from "../store/useTerminalStore";

interface TerminalProps {
  sessionId: string;
  resizable?: boolean;
  minWidth?: number;
  minHeight?: number;
}

export function Terminal({
  sessionId,
  resizable = true,
  minWidth = 1100,
  minHeight = 750,
}: TerminalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Get custom dimensions from store for persistence
  const customDimensions = useTerminalStore(
    useShallow((state) => state.terminals.get(sessionId)?.customDimensions),
  );

  useTerminal(containerRef as React.RefObject<HTMLDivElement>, sessionId);

  const { handleMouseDown, isResizing } = useTerminalResize(
    wrapperRef as React.RefObject<HTMLDivElement>,
    sessionId,
    minWidth,
    minHeight,
  );

  // Apply custom dimensions if they exist, otherwise use minWidth/minHeight as initial size
  const style = {
    width: `${customDimensions?.width ?? minWidth}px`,
    height: `${customDimensions?.height ?? minHeight}px`,
    flex: "none",
  };

  return (
    <div
      className={`terminal-wrapper ${isResizing ? "resizing" : ""}`}
      ref={wrapperRef}
      style={style}
    >
      <div className="terminal-label">{sessionId}</div>
      <div className="terminal" ref={containerRef}></div>
      {resizable && (
        <button
          type="button"
          className="terminal-resize-handle"
          onMouseDown={handleMouseDown}
          title="Drag to resize"
          aria-label="Resize terminal"
        />
      )}
    </div>
  );
}
