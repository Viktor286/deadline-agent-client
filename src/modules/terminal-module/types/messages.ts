export interface TerminalTheme {
  background?: string;
  foreground?: string;
  cursor?: string;
  cursorAccent?: string;
  selectionBackground?: string;
  selectionForeground?: string;
  black?: string;
  red?: string;
  green?: string;
  yellow?: string;
  blue?: string;
  magenta?: string;
  cyan?: string;
  white?: string;
  brightBlack?: string;
  brightRed?: string;
  brightGreen?: string;
  brightYellow?: string;
  brightBlue?: string;
  brightMagenta?: string;
  brightCyan?: string;
  brightWhite?: string;
}

/**
 * Server configuration for multi-server support
 */
export interface ServerConfig {
  id: string; // Unique identifier: "macbook", "linux-vm", "desktop-01"
  name: string; // Display name: "MacBook Pro", "Linux Development VM"
  url: string; // WebSocket URL: "ws://192.168.1.100:3001/ws"
  isDefault?: boolean; // Mark as default server for session creation
  color?: string; // Color for UI badges: "#3b82f6"
}

/**
 * Connection status for a server
 */
export type ConnectionStatus =
  | "connected"
  | "connecting"
  | "disconnected"
  | "error";

export type ClientMessage =
  | { type: "prompt"; text: string; target?: string }
  | { type: "clear" }
  | {
      type: "create_session";
      command: string;
      args?: string[];
      sessionName?: string;
      cwd?: string; // Target folder path
      theme?: TerminalTheme; // xterm theme
    }
  | { type: "destroy_session"; sessionId: string }
  | { type: "list_sessions" }
  | { type: "resize"; sessionId: string; cols: number; rows: number }
  | { type: "reattach_session"; sessionId: string };

export type ServerMessage =
  | { type: "info"; text: string }
  | { type: "output"; source: string; text: string }
  | { type: "error"; text: string }
  | { type: "session_created"; sessionId: string; command: string; pid: number }
  | { type: "session_destroyed"; sessionId: string; reason: string }
  | {
      type: "session_list";
      sessions: Array<{ sessionId: string; command: string; pid: number }>;
    }
  | { type: "session_reattached"; sessionId: string; scrollback: string };
