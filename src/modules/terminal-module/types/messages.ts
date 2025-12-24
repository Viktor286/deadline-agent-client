export type ClientMessage =
  | { type: "prompt"; text: string; target?: string }
  | { type: "clear" }
  | {
      type: "create_session";
      command: string;
      args?: string[];
      sessionName?: string;
    }
  | { type: "destroy_session"; sessionId: string }
  | { type: "list_sessions" }
  | { type: "resize"; sessionId: string; cols: number; rows: number };

export type ServerMessage =
  | { type: "info"; text: string }
  | { type: "output"; source: string; text: string }
  | { type: "error"; text: string }
  | { type: "session_created"; sessionId: string; command: string; pid: number }
  | { type: "session_destroyed"; sessionId: string; reason: string }
  | {
      type: "session_list";
      sessions: Array<{ sessionId: string; command: string; pid: number }>;
    };
