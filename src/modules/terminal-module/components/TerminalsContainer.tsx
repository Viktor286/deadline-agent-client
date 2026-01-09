import { useShallow } from "zustand/react/shallow";
import { useTerminalStore } from "../store/useTerminalStore";
import { Terminal } from "./Terminal";

interface TerminalsContainerProps {
  subtaskId: string;
  debugUi: boolean;
}

export function TerminalsContainer({
  subtaskId,
  debugUi,
}: TerminalsContainerProps) {
  // Filter terminals by this subtask only
  const terminals = useTerminalStore(
    useShallow((state) => state.getTerminalsForSubtask(subtaskId)),
  );

  return (
    <div id="terminals-container" className="flex flex-col gap-2">
      {terminals.map((terminal) => (
        <Terminal
          key={terminal.sessionId}
          sessionId={terminal.sessionId}
          debugUi={debugUi}
        />
      ))}

      {terminals.length === 0 && (
        <div className="no-terminals flex flex-col items-center justify-center p-8 text-muted-foreground bg-muted/10 rounded-lg border border-dashed">
          <p>No active terminals for this subtask.</p>
        </div>
      )}
    </div>
  );
}
