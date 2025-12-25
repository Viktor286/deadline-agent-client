import { FitAddon } from "@xterm/addon-fit";
import { Terminal } from "@xterm/xterm";
import { create } from "zustand";
import type { ClientMessage, ServerMessage } from "../types/messages";
import { extractTerminalText } from "../utils/terminalTextExtractor";
import { normalizeRenderedText } from "../utils/textNormalizer";

/**
 * Debounce utility - delays function execution until after a period of inactivity
 */
function debounce<T extends (...args: unknown[]) => void>(
  func: T,
  delay: number,
): T & { cancel: () => void } {
  let timeoutId: number | undefined;

  const debounced = function (this: unknown, ...args: Parameters<T>) {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
    timeoutId = window.setTimeout(() => {
      func.apply(this, args);
    }, delay);
  } as T & { cancel: () => void };

  debounced.cancel = () => {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
      timeoutId = undefined;
    }
  };

  return debounced;
}

/**
 * Persistent terminal instance that survives React component lifecycle
 */
export interface PersistentTerminal {
  sessionId: string;
  command: string;
  pid: number;
  terminal: Terminal;
  fitAddon: FitAddon;
  isAttached: boolean;
  containerRef: HTMLDivElement | null;
  lastDimensions: { width: number; height: number };
  customDimensions?: { width: number; height: number };
  resizeObserver: ResizeObserver | null;
  debouncedFit: ((() => void) & { cancel: () => void }) | null;
  renderTimerRef: number;
  lastRenderedSnapshot: string;
}

/**
 * Terminal store interface
 */
export interface TerminalStore {
  // State
  terminals: Map<string, PersistentTerminal>;
  wsConnection: WebSocket | null;
  connectionStatus: string;
  reconnectAttempts: number;
  reconnectTimeoutRef: number;

  // Selectors
  getTerminalsForSubtask: (subtaskId: string) => PersistentTerminal[];

  // Terminal lifecycle
  createTerminal: (sessionId: string, command: string, pid: number) => void;
  destroyTerminal: (sessionId: string) => void;
  attachTerminal: (sessionId: string, container: HTMLDivElement) => void;
  detachTerminal: (sessionId: string) => void;

  // Terminal operations
  writeToTerminal: (sessionId: string, data: string) => void;
  resizeTerminal: (sessionId: string) => void;
  setTerminalDimensions: (
    sessionId: string,
    dimensions: { width: number; height: number },
  ) => void;

  // WebSocket
  initWebSocket: (url: string) => void;
  closeWebSocket: () => void;
  sendMessage: (msg: ClientMessage) => void;
  handleMessage: (msg: ServerMessage) => void;

  // Debug logging
  logUI: (event: string, data?: unknown) => void;
}

/**
 * Global terminal store
 * Manages persistent xterm instances independently of React lifecycle
 */
export const useTerminalStore = create<TerminalStore>()((set, get) => ({
  // Initial state
  terminals: new Map(),
  wsConnection: null,
  connectionStatus: "Disconnected",
  reconnectAttempts: 0,
  reconnectTimeoutRef: 0,

  // Debug logger (checks URL param)
  logUI: (event: string, data?: unknown) => {
    const DEBUG_PARAM = new URLSearchParams(location.search).get("debug");
    const DEBUG_MODE =
      DEBUG_PARAM === "0" ? "off" : DEBUG_PARAM === "all" ? "all" : "rendered";

    if (DEBUG_MODE === "off") return;
    if (DEBUG_MODE === "rendered" && !event.endsWith(".rendered")) return;

    const prefix =
      DEBUG_MODE === "all" ? `[UI ${new Date().toISOString()}] ` : "[UI] ";

    if (data !== undefined) console.log(prefix + event, data);
    else console.log(prefix + event);
  },

  // ============================================
  // SELECTORS
  // ============================================

  /**
   * Get all terminals for a specific subtask
   * Filters by sessionId prefix: "${subtaskId}:"
   */
  getTerminalsForSubtask: (subtaskId: string) => {
    const state = get();
    const prefix = `${subtaskId}:`;
    return Array.from(state.terminals.values()).filter((terminal) =>
      terminal.sessionId.startsWith(prefix),
    );
  },

  // ============================================
  // TERMINAL LIFECYCLE METHODS
  // ============================================

  /**
   * Create a new persistent terminal instance
   * Called when server sends "session_created" message
   */
  createTerminal: (sessionId: string, command: string, pid: number) => {
    const state = get();

    // Don't create if already exists
    if (state.terminals.has(sessionId)) {
      console.warn(`Terminal ${sessionId} already exists`);
      return;
    }

    // Create xterm instance
    const term = new Terminal({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: 'Menlo, Monaco, "Courier New", monospace',
      theme: {
        background: "#000000",
        foreground: "#ffffff",
      },
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);

    // Setup input handler to send data to server
    term.onData((data) => {
      get().logUI(`${sessionId}.onData`, data);
      get().sendMessage({ type: "prompt", text: data, target: sessionId });
    });

    // Create persistent terminal object
    const persistentTerminal: PersistentTerminal = {
      sessionId,
      command,
      pid,
      terminal: term,
      fitAddon,
      isAttached: false,
      containerRef: null,
      lastDimensions: { width: 0, height: 0 },
      resizeObserver: null,
      debouncedFit: null,
      renderTimerRef: 0,
      lastRenderedSnapshot: "",
    };

    // Setup render tracking
    // NOTE: This callback intentionally mutates renderTimerRef and lastRenderedSnapshot
    // for performance. These hot-path values don't need to trigger React re-renders.
    term.onRender(() => {
      const pt = get().terminals.get(sessionId);
      if (!pt) return;

      if (pt.renderTimerRef) return;

      // HOT PATH - mutable for performance
      pt.renderTimerRef = window.setTimeout(() => {
        const currentPt = get().terminals.get(sessionId);
        if (!currentPt) return;

        currentPt.renderTimerRef = 0;
        const rendered = normalizeRenderedText(
          extractTerminalText(currentPt.terminal),
        );
        if (rendered !== currentPt.lastRenderedSnapshot) {
          currentPt.lastRenderedSnapshot = rendered;
          get().logUI(`${sessionId}.rendered`, rendered);
        }
      }, 30);
    });

    const newTerminals = new Map(state.terminals);
    newTerminals.set(sessionId, persistentTerminal);
    set({ terminals: newTerminals });
    get().logUI("terminal.created", { sessionId, command, pid });
  },

  /**
   * Destroy a terminal instance (truly dispose)
   * Called when server sends "session_destroyed" or user explicitly destroys
   */
  destroyTerminal: (sessionId: string) => {
    const state = get();
    const terminal = state.terminals.get(sessionId);

    if (!terminal) {
      console.warn(`Terminal ${sessionId} not found`);
      return;
    }

    // Detach from DOM if attached
    if (terminal.isAttached) {
      get().detachTerminal(sessionId);
    }

    // Clean up timers
    if (terminal.renderTimerRef) {
      clearTimeout(terminal.renderTimerRef);
    }

    // Dispose xterm instance
    terminal.terminal.dispose();

    // Remove from map
    const newTerminals = new Map(state.terminals);
    newTerminals.delete(sessionId);
    set({ terminals: newTerminals });
    get().logUI("terminal.destroyed", { sessionId });
  },

  // ============================================
  // ATTACH/DETACH METHODS
  // ============================================

  /**
   * Attach terminal to a DOM container
   * Called when React component mounts
   */
  attachTerminal: (sessionId: string, container: HTMLDivElement) => {
    let terminal = get().terminals.get(sessionId);

    if (!terminal) {
      console.warn(`Terminal ${sessionId} not found for attachment`);
      return;
    }

    // If already attached to a different container, detach first
    if (terminal.isAttached && terminal.containerRef !== container) {
      get().detachTerminal(sessionId);
      // Re-fetch terminal after detach to get the latest state
      terminal = get().terminals.get(sessionId);
      if (!terminal) return;
    } else if (terminal.isAttached && terminal.containerRef === container) {
      // Already attached to this container, nothing to do
      return;
    }

    // Attach to new container
    try {
      terminal.terminal.open(container);
      terminal.fitAddon.fit();

      // IMPORTANT: Send initial dimensions to server immediately upon attachment
      // This ensures even new sessions start with correct cols/rows
      const cols = terminal.terminal.cols;
      const rows = terminal.terminal.rows;
      get().sendMessage({
        type: "resize",
        sessionId,
        cols,
        rows,
      });
      get().logUI("terminal.resize.initial", { sessionId, cols, rows });
    } catch (e) {
      console.error(`[${sessionId}] Failed to open terminal in container:`, e);
      return;
    }

    // Initialize dimensions tracking
    const initialRect = container.getBoundingClientRect();
    const lastDimensions = {
      width: Math.floor(initialRect.width),
      height: Math.floor(initialRect.height),
    };

    // Create debounced fit function with dimension validation
    const debouncedFit = debounce(() => {
      const currentTerminal = get().terminals.get(sessionId);
      if (
        !currentTerminal ||
        !currentTerminal.isAttached ||
        !currentTerminal.containerRef
      ) {
        return;
      }

      try {
        const rect = currentTerminal.containerRef.getBoundingClientRect();
        const currentWidth = Math.floor(rect.width);
        const currentHeight = Math.floor(rect.height);

        // Skip if container has no dimensions
        if (currentWidth <= 0 || currentHeight <= 0) {
          return;
        }

        // Check if dimensions actually changed (2px threshold)
        const lastWidth = currentTerminal.lastDimensions.width;
        const lastHeight = currentTerminal.lastDimensions.height;
        const widthDelta = Math.abs(currentWidth - lastWidth);
        const heightDelta = Math.abs(currentHeight - lastHeight);

        if (widthDelta < 2 && heightDelta < 2) {
          return;
        }

        // Update tracked dimensions (HOT PATH - mutable for performance)
        currentTerminal.lastDimensions = {
          width: currentWidth,
          height: currentHeight,
        };

        currentTerminal.fitAddon.fit();

        // Send resize message to server
        const cols = currentTerminal.terminal.cols;
        const rows = currentTerminal.terminal.rows;
        get().sendMessage({
          type: "resize",
          sessionId,
          cols,
          rows,
        });

        get().logUI("terminal.resize.fit", {
          terminal: sessionId,
          width: currentWidth,
          height: currentHeight,
          cols,
          rows,
        });
      } catch (e) {
        console.warn("Failed to fit terminal on resize:", e);
      }
    }, 100);

    // Setup ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const currentTerminal = get().terminals.get(sessionId);
        if (entry.target === currentTerminal?.containerRef) {
          debouncedFit();
        }
      }
    });

    resizeObserver.observe(container);

    // Update terminals map immutably to trigger re-renders
    const newTerminals = new Map(get().terminals);
    const updatedTerminal: PersistentTerminal = {
      ...terminal,
      containerRef: container,
      isAttached: true,
      lastDimensions,
      resizeObserver,
      debouncedFit,
    };
    newTerminals.set(sessionId, updatedTerminal);
    set({ terminals: newTerminals });

    // Force an initial fit and sync with server
    // We do this after a small delay to ensure the DOM has updated
    setTimeout(() => {
      updatedTerminal.debouncedFit?.();
    }, 50);

    get().logUI("terminal.attached", { sessionId });
  },

  /**
   * Detach terminal from DOM container
   * Called when React component unmounts
   * Terminal instance persists in memory!
   */
  detachTerminal: (sessionId: string) => {
    const state = get();
    const terminal = state.terminals.get(sessionId);

    if (!terminal || !terminal.isAttached) {
      return;
    }

    // Clean up ResizeObserver
    if (terminal.resizeObserver) {
      terminal.resizeObserver.disconnect();
    }

    // Cancel debounced fit
    if (terminal.debouncedFit) {
      terminal.debouncedFit.cancel();
    }

    // Create updated terminal object with detached state (IMMUTABLE UPDATE)
    const updatedTerminal: PersistentTerminal = {
      ...terminal,
      isAttached: false,
      containerRef: null,
      resizeObserver: null,
      debouncedFit: null,
    };

    // Update terminals map immutably to trigger re-renders
    const newTerminals = new Map(state.terminals);
    newTerminals.set(sessionId, updatedTerminal);
    set({ terminals: newTerminals });

    get().logUI("terminal.detached", { sessionId });
  },

  // ============================================
  // TERMINAL OPERATIONS
  // ============================================

  /**
   * Write data to a specific terminal
   */
  writeToTerminal: (sessionId: string, data: string) => {
    const terminal = get().terminals.get(sessionId);
    if (!terminal) {
      console.warn(`Terminal ${sessionId} not found for write`);
      return;
    }

    // DEBUG: Check for non-string data or other issues
    if (typeof data !== "string") {
      get().logUI(`${sessionId}.error.non_string`, { type: typeof data, data });
      try {
        data = JSON.stringify(data);
      } catch (e) {
        data = String(data);
      }
    }

    // Defensive check: don't write to disposed terminals
    // xterm terminal doesn't have a public 'isDisposed' property, 
    // but we can check if it has been cleaned up.
    try {
      get().logUI(`${sessionId}.write`, data.length > 100 ? data.substring(0, 100) + "..." : data);
      
      terminal.terminal.write(data, () => {
        const currentPt = get().terminals.get(sessionId);
        if (!currentPt) return;

        try {
          // Trigger render snapshot
          const text = extractTerminalText(currentPt.terminal);
          const rendered = normalizeRenderedText(text);
          
          if (rendered !== currentPt.lastRenderedSnapshot) {
            currentPt.lastRenderedSnapshot = rendered;
            get().logUI(`${sessionId}.rendered`, rendered);
          }
        } catch (e) {
          console.error(`[${sessionId}] Error in write callback:`, e);
        }
      });
    } catch (e) {
      console.error(`[${sessionId}] Failed to write to terminal:`, e);
    }
  },

  /**
   * Manually trigger terminal resize
   */
  resizeTerminal: (sessionId: string) => {
    const terminal = get().terminals.get(sessionId);
    if (!terminal || !terminal.isAttached) {
      return;
    }

    try {
      terminal.fitAddon.fit();

      // Send resize message to server
      const cols = terminal.terminal.cols;
      const rows = terminal.terminal.rows;
      get().sendMessage({
        type: "resize",
        sessionId,
        cols,
        rows,
      });

      get().logUI("terminal.resize.manual", { sessionId, cols, rows });
    } catch (e) {
      console.warn("Failed to manually resize terminal:", e);
    }
  },

  /**
   * Set custom dimensions for a terminal
   */
  setTerminalDimensions: (sessionId, dimensions) => {
    const state = get();
    const terminal = state.terminals.get(sessionId);
    if (!terminal) return;

    const newTerminals = new Map(state.terminals);
    newTerminals.set(sessionId, {
      ...terminal,
      customDimensions: dimensions,
    });
    set({ terminals: newTerminals });
    get().logUI("terminal.dimensions.saved", { sessionId, ...dimensions });
  },

  // ============================================
  // WEBSOCKET METHODS
  // ============================================

  /**
   * Initialize WebSocket connection with auto-reconnect
   */
  initWebSocket: (url: string) => {
    const state = get();

    // Don't create new connection if already connected
    if (
      state.wsConnection &&
      state.wsConnection.readyState === WebSocket.OPEN
    ) {
      console.warn("WebSocket already connected");
      return;
    }

    // Clean up any previous reconnection attempts
    if (state.reconnectTimeoutRef) {
      clearTimeout(state.reconnectTimeoutRef);
      set({ reconnectTimeoutRef: 0 });
    }

    // Close existing connection if any
    if (state.wsConnection) {
      state.wsConnection.close();
    }

    const isUnmounted = false;

    const connect = () => {
      if (isUnmounted) return;

      const ws = new WebSocket(url);

      ws.addEventListener("open", () => {
        set({
          wsConnection: ws,
          connectionStatus: "Connected",
          reconnectAttempts: 0,
        });
        get().logUI("ws.open", url);
      });

      ws.addEventListener("close", () => {
        set({
          wsConnection: null,
          connectionStatus: "Disconnected",
        });
        get().logUI("ws.close");

        // Attempt reconnect with exponential backoff
        const attempts = get().reconnectAttempts;
        if (!isUnmounted && attempts < 5) {
          const delay = Math.min(1000 * 2 ** attempts, 5000);

          set({
            reconnectAttempts: attempts + 1,
            connectionStatus: `Reconnecting (${attempts + 1}/5)...`,
          });

          const timeoutId = window.setTimeout(() => connect(), delay);
          set({ reconnectTimeoutRef: timeoutId });
        }
      });

      ws.addEventListener("error", (e) => {
        set({ connectionStatus: "Error" });
        get().logUI("ws.error", e);
      });

      ws.addEventListener("message", (event) => {
        try {
          const msg = JSON.parse(event.data) as ServerMessage;
          get().logUI("ws.message", msg);
          get().handleMessage(msg);
        } catch (e) {
          console.error("Bad message", e, event.data);
        }
      });
    };

    connect();
  },

  /**
   * Close WebSocket connection
   */
  closeWebSocket: () => {
    const state = get();

    // Clear reconnect timeout
    if (state.reconnectTimeoutRef) {
      clearTimeout(state.reconnectTimeoutRef);
    }

    // Close connection
    if (state.wsConnection) {
      state.wsConnection.close();
    }

    set({
      wsConnection: null,
      connectionStatus: "Disconnected",
      reconnectAttempts: 0,
      reconnectTimeoutRef: 0,
    });
  },

  /**
   * Send message to server
   */
  sendMessage: (msg: ClientMessage) => {
    const ws = get().wsConnection;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
      get().logUI("ws.send", msg);
    } else {
      console.warn("WebSocket not connected, cannot send message", msg);
    }
  },

  /**
   * Handle incoming server messages
   * Routes messages to appropriate handlers
   */
  handleMessage: (msg: ServerMessage) => {
    switch (msg.type) {
      case "output": {
        get().writeToTerminal(msg.source, msg.text);
        break;
      }

      case "session_created": {
        get().createTerminal(msg.sessionId, msg.command, msg.pid);
        get().logUI("info", `Session created: ${msg.sessionId}`);
        break;
      }

      case "session_destroyed": {
        get().destroyTerminal(msg.sessionId);
        get().logUI(
          "info",
          `Session destroyed: ${msg.sessionId} (${msg.reason})`,
        );
        break;
      }

      case "session_list": {
        // Recreate terminals from server session list
        msg.sessions.forEach((session) => {
          if (!get().terminals.has(session.sessionId)) {
            get().createTerminal(
              session.sessionId,
              session.command,
              session.pid,
            );
          }
        });
        break;
      }

      case "info": {
        const infoMsg = `\x1b[36m[INFO] ${msg.text}\x1b[0m`;
        get().logUI("info.broadcast", msg.text);

        // Broadcast to all terminals
        get().terminals.forEach((terminal) => {
          get().writeToTerminal(terminal.sessionId, `${infoMsg}\r\n`);
        });
        break;
      }

      case "error": {
        const errorMsg = `\x1b[31m[ERROR] ${msg.text}\x1b[0m`;
        get().logUI("error.broadcast", msg.text);

        // Broadcast to all terminals
        get().terminals.forEach((terminal) => {
          get().writeToTerminal(terminal.sessionId, `${errorMsg}\r\n`);
        });
        break;
      }
    }
  },
}));
