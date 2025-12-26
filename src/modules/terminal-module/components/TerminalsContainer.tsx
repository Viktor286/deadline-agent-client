import { RefreshCw } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { useTerminalStore } from "../store/useTerminalStore";
import { Terminal } from "./Terminal";

interface TerminalsContainerProps {
  subtaskId: string;
}

export function TerminalsContainer({ subtaskId }: TerminalsContainerProps) {
  // Filter terminals by this subtask only
  const terminals = useTerminalStore(
    useShallow((state) => state.getTerminalsForSubtask(subtaskId)),
  );

  const { refreshSessions, totalTerminals, connectionStatus } = useTerminalStore(
    useShallow((state) => ({
      refreshSessions: state.refreshSessions,
      totalTerminals: state.terminals.size,
      connectionStatus: state.connectionStatus,
    })),
  );

  console.log(`[TerminalsContainer] Rendering for ${subtaskId}. Terminals: ${terminals.length}`);

  return (
    <div id="terminals-container" className="flex flex-col gap-2">
      {terminals.map((terminal) => (
        <Terminal key={terminal.sessionId} sessionId={terminal.sessionId} />
      ))}

      {terminals.length === 0 && (
        <div className="no-terminals flex flex-col items-center justify-center p-8 text-muted-foreground bg-muted/10 rounded-lg border border-dashed">
          <p className="mb-4">No active terminals for this subtask.</p>
          <div className="flex flex-col gap-2 text-xs font-mono opacity-70">
            <div>Status: {connectionStatus}</div>
            <div>Total Sessions (Global): {totalTerminals}</div>
            <div>Subtask ID: {subtaskId}</div>
          </div>
          <button
            onClick={() => refreshSessions()}
            className="mt-4 flex items-center gap-2 px-3 py-1.5 bg-primary/10 hover:bg-primary/20 rounded text-sm transition-colors"
          >
            <RefreshCw className="w-3 h-3" />
            Sync with Server
          </button>
        </div>
      )}
    </div>
  );
}
