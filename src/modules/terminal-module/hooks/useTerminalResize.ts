import {
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useTerminalStore } from "../store/useTerminalStore";

export interface UseTerminalResizeReturn {
  handleMouseDown: (e: React.MouseEvent) => void;
  isResizing: boolean;
}

/**
 * Hook for handling terminal resize via mouse drag
 * @param wrapperRef - Reference to the terminal wrapper element
 * @param sessionId - Session ID for persistence
 * @param minWidth - Minimum width in pixels (default: 200)
 * @param minHeight - Minimum height in pixels (default: 100)
 */
export function useTerminalResize(
  wrapperRef: RefObject<HTMLDivElement>,
  sessionId: string,
  minWidth = 200,
  minHeight = 100,
): UseTerminalResizeReturn {
  const [isResizing, setIsResizing] = useState(false);
  const startPosRef = useRef({ x: 0, y: 0 });
  const startSizeRef = useRef({ width: 0, height: 0 });
  const { setTerminalDimensions } = useTerminalStore();

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!wrapperRef.current) return;

      const deltaX = e.clientX - startPosRef.current.x;
      const deltaY = e.clientY - startPosRef.current.y;

      const newWidth = Math.max(minWidth, startSizeRef.current.width + deltaX);
      const newHeight = Math.max(
        minHeight,
        startSizeRef.current.height + deltaY,
      );

      // Set explicit dimensions and remove flex sizing
      wrapperRef.current.style.width = `${newWidth}px`;
      wrapperRef.current.style.height = `${newHeight}px`;
      wrapperRef.current.style.flex = "none"; // Override flex: 1 from CSS
    },
    [wrapperRef, minWidth, minHeight],
  );

  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
    document.removeEventListener("mousemove", handleMouseMove);
    document.removeEventListener("mouseup", handleMouseUp);
    document.body.style.cursor = "";
    document.body.style.userSelect = "";

    // Persist dimensions to store
    if (wrapperRef.current) {
      const rect = wrapperRef.current.getBoundingClientRect();
      setTerminalDimensions(sessionId, {
        width: Math.floor(rect.width),
        height: Math.floor(rect.height),
      });
    }
  }, [handleMouseMove, sessionId, setTerminalDimensions, wrapperRef]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (!wrapperRef.current) return;

      setIsResizing(true);

      const rect = wrapperRef.current.getBoundingClientRect();
      startPosRef.current = { x: e.clientX, y: e.clientY };
      startSizeRef.current = { width: rect.width, height: rect.height };

      // Set cursor for entire document during resize
      document.body.style.cursor = "nwse-resize";
      document.body.style.userSelect = "none";

      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
    },
    [wrapperRef, handleMouseMove, handleMouseUp],
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [handleMouseMove, handleMouseUp]);

  return { handleMouseDown, isResizing };
}
