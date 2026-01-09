import { RefreshCw } from "lucide-react";
import { useRef } from "react";
import { useShallow } from "zustand/react/shallow";
import { useTerminal } from "../hooks/useTerminal";
import { useTerminalResize } from "../hooks/useTerminalResize";
import { useTerminalStore } from "../store/useTerminalStore";

interface TerminalProps {
  sessionId: string;
  resizable?: boolean;
  debugUi?: boolean;
  minWidth?: number;
  minHeight?: number;
  fillParent?: boolean;
}

export function Terminal({
  sessionId,
  debugUi = false,
  resizable = true,
  minWidth = 1100,
  minHeight = 750,
  fillParent = true,
}: TerminalProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Get custom dimensions from store for persistence
  const customDimensions = useTerminalStore(
    useShallow((state) => state.terminals.get(sessionId)?.customDimensions),
  );

  const { resizeTerminal, terminals } = useTerminalStore(
    useShallow((state) => ({
      resizeTerminal: state.resizeTerminal,
      terminals: state.terminals,
    })),
  );

  useTerminal(containerRef as React.RefObject<HTMLDivElement>, sessionId);

  const { handleMouseDown, isResizing } = useTerminalResize(
    wrapperRef as React.RefObject<HTMLDivElement>,
    sessionId,
    minWidth,
    minHeight,
  );

  const handleManualRefresh = () => {
    resizeTerminal(sessionId);
    const term = terminals.get(sessionId);
    if (term) {
      term.terminal.refresh(0, term.terminal.rows - 1);
    }
  };

  // Apply custom dimensions if they exist, otherwise use minWidth/minHeight as initial size
  // If fillParent is true, ignore custom dimensions and use 100%
  const style = fillParent
    ? {
        width: "100%",
        height: "100%",
        flex: 1,
      }
    : {
        width: `${customDimensions?.width ?? minWidth}px`,
        height: `${customDimensions?.height ?? minHeight}px`,
        flex: "none",
      };

  return (
    <div
      className={`terminal-wrapper ${isResizing ? "resizing" : ""} ${fillParent ? "fill-parent" : ""}`}
      ref={wrapperRef}
      style={style}
    >
      {debugUi && (
        <div className="terminal-header flex items-center justify-between px-2 bg-muted/50 border-b">
          <div className="terminal-label text-[10px] font-mono opacity-70">
            {sessionId}
          </div>
          <button
            type="button"
            onClick={handleManualRefresh}
            className="p-1 hover:bg-muted rounded transition-colors"
            title="Force refresh & resize"
          >
            <RefreshCw className="h-3 w-3" />
          </button>
        </div>
      )}
      <div className="terminal" ref={containerRef}></div>
      {resizable && !fillParent && (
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
