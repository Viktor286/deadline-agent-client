export interface TerminalHeaderViewProps {
  sessionId: string;
  serverName: string;
  serverColor?: string;
  onRefresh: () => void;
}

/**
 * Pure presentational component for terminal header with server badge
 * Displays session ID, server badge, and refresh button
 */
export function TerminalHeaderView({
  sessionId,
  serverName,
  serverColor,
  onRefresh,
}: TerminalHeaderViewProps) {
  return (
    <div className="terminal-header flex items-center justify-between px-2 bg-muted/50 border-b">
      <div className="flex items-center gap-2">
        {/* Server badge */}
        <span
          className="server-badge text-[10px] px-1.5 py-0.5 rounded font-semibold"
          style={{
            backgroundColor: serverColor || "#6b7280",
            color: "white",
            textShadow: "0 1px 2px rgba(0, 0, 0, 0.5)",
          }}
          title={`Server: ${serverName}`}
        >
          {serverName}
        </span>

        {/* Session ID */}
        <div className="terminal-label text-[10px] font-mono opacity-70">
          {sessionId}
        </div>
      </div>

      {/* Refresh button */}
      <button
        type="button"
        onClick={onRefresh}
        className="terminal-refresh-btn text-sm opacity-60 hover:opacity-100 transition-opacity px-2 py-1"
        title="Refresh terminal"
      >
        ↻
      </button>
    </div>
  );
}
