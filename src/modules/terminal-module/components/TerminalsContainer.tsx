import type { TerminalHandle } from "../hooks/useTerminal";
import { Terminal } from "./Terminal";

interface TerminalState {
  sessionId: string;
  command: string;
  pid: number;
}

interface TerminalsContainerProps {
  terminals: TerminalState[];
  onTerminalData: (sessionId: string, data: string) => void;
  onTerminalRef: (sessionId: string, handle: TerminalHandle | null) => void;
}

export function TerminalsContainer({
  terminals,
  onTerminalData,
  onTerminalRef,
}: TerminalsContainerProps) {
  return (
    <div id="terminals-container">
      {terminals.map((terminal) => (
        <Terminal
          key={terminal.sessionId}
          name={terminal.sessionId}
          label={`${terminal.command} (${terminal.sessionId})`}
          onData={(data) => onTerminalData(terminal.sessionId, data)}
          ref={(handle) => onTerminalRef(terminal.sessionId, handle)}
        />
      ))}

      {terminals.length === 0 && (
        <div className="no-terminals">
          <p>No terminals active. Sessions will be created automatically.</p>
        </div>
      )}
    </div>
  );
}
