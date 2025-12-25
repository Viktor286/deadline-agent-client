import { useRef } from "react";
import { useTerminal } from "../hooks/useTerminal";
import { useTerminalResize } from "../hooks/useTerminalResize";

interface TerminalProps {
  sessionId: string;
  resizable?: boolean;
  minWidth?: number;
  minHeight?: number;
}

export function Terminal({
  sessionId,
  resizable = true,
  minWidth = 200,
  minHeight = 100,
}: TerminalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useTerminal(containerRef as React.RefObject<HTMLDivElement>, sessionId);

  const { handleMouseDown, isResizing } = useTerminalResize(
    wrapperRef as React.RefObject<HTMLDivElement>,
    minWidth,
    minHeight,
  );

  return (
    <div
      className={`terminal-wrapper ${isResizing ? "resizing" : ""}`}
      ref={wrapperRef}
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
