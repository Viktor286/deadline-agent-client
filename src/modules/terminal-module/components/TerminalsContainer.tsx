import { useShallow } from "zustand/react/shallow";
import { useTerminalStore } from "../store/useTerminalStore";
import { Terminal } from "./Terminal";

export function TerminalsContainer() {
  const terminals = useTerminalStore(
    useShallow((state) => Array.from(state.terminals.values())),
  );

  return (
    <div id="terminals-container">
      {terminals.map((terminal) => (
        <Terminal key={terminal.sessionId} sessionId={terminal.sessionId} />
      ))}

      {terminals.length === 0 && (
        <div className="no-terminals">
          <p>No terminals active. Sessions will be created automatically.</p>
        </div>
      )}
    </div>
  );
}
