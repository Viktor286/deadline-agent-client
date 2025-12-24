import { forwardRef, useImperativeHandle, useRef } from "react";
import { type TerminalHandle, useTerminal } from "../hooks/useTerminal";
import { useTerminalResize } from "../hooks/useTerminalResize";
import type { ClientMessage } from "../types/messages";

interface TerminalProps {
  name: string;
  label: string;
  onData: (data: string) => void;
  send?: (message: ClientMessage) => void;
  resizable?: boolean;
  minWidth?: number;
  minHeight?: number;
}

export const Terminal = forwardRef<TerminalHandle, TerminalProps>(
  (
    {
      name,
      label,
      onData,
      send,
      resizable = true,
      minWidth = 200,
      minHeight = 100,
    },
    ref,
  ) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const terminalHandle = useTerminal(containerRef, name, onData, send);
    const { handleMouseDown, isResizing } = useTerminalResize(
      wrapperRef,
      minWidth,
      minHeight,
    );

    useImperativeHandle(ref, () => terminalHandle, [terminalHandle]);

    return (
      <div
        className={`terminal-wrapper ${isResizing ? "resizing" : ""}`}
        ref={wrapperRef}
      >
        <div className="terminal-label">{label}</div>
        <div className="terminal" ref={containerRef}></div>
        {resizable && (
          <div
            className="terminal-resize-handle"
            onMouseDown={handleMouseDown}
            title="Drag to resize"
          />
        )}
      </div>
    );
  },
);

Terminal.displayName = "Terminal";
