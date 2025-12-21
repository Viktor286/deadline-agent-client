import { useRef, forwardRef, useImperativeHandle } from 'react';
import { useTerminal, TerminalHandle } from '../hooks/useTerminal';

interface TerminalProps {
  name: string;
  label: string;
  onData: (data: string) => void;
}

export const Terminal = forwardRef<TerminalHandle, TerminalProps>(
  ({ name, label, onData }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const terminalHandle = useTerminal(containerRef, name, onData);

    useImperativeHandle(ref, () => terminalHandle, [terminalHandle]);

    return (
      <div className="terminal-wrapper">
        <div className="terminal-label">{label}</div>
        <div className="terminal" ref={containerRef}></div>
      </div>
    );
  }
);

Terminal.displayName = 'Terminal';
