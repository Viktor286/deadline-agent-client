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

  return (
    <div id="terminals-container" className="flex flex-col gap-2">
      {terminals.map((terminal) => (
        <Terminal key={terminal.sessionId} sessionId={terminal.sessionId} />
      ))}

      {terminals.length === 0 && (
        <div className="no-terminals flex flex-col items-center justify-center p-8 text-muted-foreground bg-muted/10 rounded-lg border border-dashed">
          <p>No active terminals for this subtask.</p>
          <p className="text-xs opacity-70 mt-2">
            Sessions will be created automatically when you run commands.
          </p>
        </div>
      )}
    </div>
  );
}
