import { useEffect, useRef } from "react";
import { useTerminalStore } from "../store/useTerminalStore";

/**
 * TerminalHiddenPool
 * 
 * A hidden container in the DOM where detached terminals reside.
 * This ensures that xterm instances remain attached to the document even when
 * not visible in the UI, preventing browser resource reclamation issues and
 * keeping the DOM tree consistent.
 */
export function TerminalHiddenPool() {
  const poolRef = useRef<HTMLDivElement>(null);
  
  // Register the pool ref in the store so detachTerminal can use it
  useEffect(() => {
    if (poolRef.current) {
      useTerminalStore.setState({ hiddenPoolRef: poolRef.current });
    }
  }, []);

  return (
    <div 
      id="terminal-hidden-pool" 
      ref={poolRef}
      style={{ 
        position: 'absolute', 
        width: '0px', 
        height: '0px', 
        overflow: 'hidden', 
        visibility: 'hidden',
        pointerEvents: 'none',
        zIndex: -9999
      }} 
    />
  );
}
