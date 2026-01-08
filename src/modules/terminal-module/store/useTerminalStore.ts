import type { FitAddon } from "@xterm/addon-fit";
import type { SerializeAddon } from "@xterm/addon-serialize";
import type { Terminal } from "@xterm/xterm";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  ClientMessage,
  ConnectionStatus,
  ServerConfig,
  ServerMessage,
  TerminalTheme,
} from "../types/messages";
import { parseSessionId } from "../utils/sessionId";

/**
 * Terminal session with persistence capability
 */
import { extractTerminalText } from "../utils/terminalTextExtractor";
import { normalizeRenderedText } from "../utils/textNormalizer";

/*
 * ARCHITECTURE NOTE:
 * This store manages the entire lifecycle of terminal sessions, WebSocket connections,
 * and DOM mounting.
 *
 * Future Refactoring Roadmap:
 * 1. Slice: createConnectionSlice (WebSocket, reconnect logic, message handling)
 * 2. Slice: createTerminalSlice (Map management, create/destroy actions)
 * 3. Slice: createMountSlice (attach/detach logic, resize observation)
 *
 * Current implementation uses a single store for simplicity and guaranteed consistency
 * during complex mounting operations.
 */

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
 * Serializable metadata for terminals (persisted in localStorage)
 */
export interface TerminalMetadata {
  customDimensions?: { width: number; height: number };
  snapshot?: string; // Serialized terminal content
  timestamp?: number;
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
  serializeAddon: SerializeAddon;
  isAttached: boolean;
  containerRef: HTMLDivElement | null;
  lastDimensions: { width: number; height: number };
  customDimensions?: { width: number; height: number };
  resizeObserver: ResizeObserver | null;
  debouncedFit: ((() => void) & { cancel: () => void }) | null;
  saveSnapshot: ((() => void) & { cancel: () => void }) | null;
  renderTimerRef: number;
  lastRenderedSnapshot: string;
  hasReattached: boolean;
}

/**
 * Server connection state for multi-server support
 */
export interface ServerConnection {
  id: string;
  name: string;
  url: string;
  color?: string;
  ws: WebSocket | null;
  status: ConnectionStatus;
  reconnectAttempts: number;
  reconnectTimeoutRef: number;
}

/**
 * Terminal store interface
 */
export interface TerminalStore {
  // State
  terminals: Map<string, PersistentTerminal>;
  terminalMetadata: Record<string, TerminalMetadata>; // Persisted
  pendingThemes: Map<string, TerminalTheme>; // Themes waiting to be applied

  // Multi-server state
  servers: Map<string, ServerConnection>;
  defaultServerId: string | null;

  // Single-server state (deprecated, kept for backward compatibility)
  wsConnection: WebSocket | null;
  wsUrl: string | null;
  connectionStatus: string;
  reconnectAttempts: number;
  reconnectTimeoutRef: number;

  hiddenPoolRef: HTMLDivElement | null; // Ref to the hidden DOM pool

  // Selectors
  getTerminalsForSubtask: (subtaskId: string) => PersistentTerminal[];
  getActiveSubtaskIds: () => string[];
  getSessionCountByServer: () => Map<string, number>;

  // Terminal lifecycle
  createTerminal: (
    sessionId: string,
    command: string,
    pid: number,
  ) => Promise<void>;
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

  // WebSocket (deprecated - use initServers for multi-server)
  initWebSocket: (url: string) => void;
  closeWebSocket: () => void;
  refreshSessions: () => void;
  sendMessage: (msg: ClientMessage) => void;
  handleMessage: (msg: ServerMessage) => void;

  // Multi-server management
  initServers: (configs: ServerConfig[]) => void;
  closeServer: (serverId: string) => void;
  sendMessageToServer: (serverId: string, msg: ClientMessage) => void;
  getServerConnection: (serverId: string) => ServerConnection | undefined;
  _initServerConnection: (config: ServerConfig) => void;

  // Debug logging
  logUI: (event: string, data?: unknown) => void;
}

/**
 * Global terminal store
 * Manages persistent xterm instances independently of React lifecycle
 */
export const useTerminalStore = create<TerminalStore>()(
  persist(
    (set, get) => ({
      // Initial state
      terminals: new Map(),
      terminalMetadata: {},
      pendingThemes: new Map(),

      // Multi-server state
      servers: new Map(),
      defaultServerId: null,

      // Single-server state (deprecated)
      wsConnection: null,
      wsUrl: null,
      connectionStatus: "Disconnected",
      reconnectAttempts: 0,
      reconnectTimeoutRef: 0,
      hiddenPoolRef: null,

      // Debug logger (checks URL param)
      logUI: (event: string, data?: unknown) => {
        const DEBUG_PARAM = new URLSearchParams(location.search).get("debug");
        const DEBUG_MODE =
          DEBUG_PARAM === "0"
            ? "off"
            : DEBUG_PARAM === "all"
              ? "all"
              : "rendered";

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
       * Filters by sessionId using standardized parsing
       */
      getTerminalsForSubtask: (subtaskId: string) => {
        const state = get();
        return Array.from(state.terminals.values()).filter((terminal) => {
          const parsed = parseSessionId(terminal.sessionId);
          return parsed.subtaskId === subtaskId;
        });
      },

      /**
       * Get all subtask IDs that currently have at least one terminal session
       */
      getActiveSubtaskIds: () => {
        const state = get();
        const subtaskIds = new Set<string>();

        for (const sessionId of state.terminals.keys()) {
          const parsed = parseSessionId(sessionId);
          if (parsed.subtaskId && parsed.subtaskId !== "unknown") {
            subtaskIds.add(parsed.subtaskId);
          }
        }

        return Array.from(subtaskIds);
      },

      /**
       * Get session count per server
       * Returns a Map of serverId -> session count
       */
      getSessionCountByServer: () => {
        const state = get();
        const counts = new Map<string, number>();

        // Initialize counts for all servers
        state.servers.forEach((_server, serverId) => {
          counts.set(serverId, 0);
        });

        // Count sessions
        state.terminals.forEach((terminal) => {
          const { serverId } = parseSessionId(terminal.sessionId);

          let targetId = serverId;
          // Map "default" legacy sessions to the actual default server ID if available
          if (targetId === "default" && state.defaultServerId) {
            targetId = state.defaultServerId;
          }

          if (targetId && counts.has(targetId)) {
            counts.set(targetId, (counts.get(targetId) || 0) + 1);
          }
        });

        return counts;
      },

      // ============================================
      // TERMINAL LIFECYCLE METHODS
      // ============================================

      /**
       * Create a new persistent terminal instance
       * Called when server sends "session_created" message
       */
      createTerminal: async (
        sessionId: string,
        command: string,
        pid: number,
      ) => {
        const state = get();
        get().logUI("terminal.create_call", { sessionId, command, pid });

        // Don't create if already exists
        if (state.terminals.has(sessionId)) {
          console.warn(`Terminal ${sessionId} already exists`);
          return;
        }

        // Dynamically import xterm only on the client
        const { Terminal } = await import("@xterm/xterm");
        const { FitAddon } = await import("@xterm/addon-fit");
        const { SerializeAddon } = await import("@xterm/addon-serialize");

        // Check for pending theme
        const pendingTheme = state.pendingThemes.get(sessionId);

        // Create xterm instance with theme
        const term = new Terminal({
          cursorBlink: true,
          fontSize: 14,
          fontFamily: 'Menlo, Monaco, "Courier New", monospace',
          theme: pendingTheme || {
            background: "#000000",
            foreground: "#ffffff",
          },
          allowProposedApi: true,
        });

        // Remove theme from pending after use
        if (pendingTheme) {
          set((state) => {
            const newPendingThemes = new Map(state.pendingThemes);
            newPendingThemes.delete(sessionId);
            return { pendingThemes: newPendingThemes };
          });
        }

        const fitAddon = new FitAddon();
        term.loadAddon(fitAddon);

        const serializeAddon = new SerializeAddon();
        term.loadAddon(serializeAddon);

        // INITIALIZE DOM: Open in an off-screen container immediately
        // This ensures the DOM structure exists and is never destroyed/re-created
        const offscreenContainer = document.createElement("div");
        offscreenContainer.style.width = "100%";
        offscreenContainer.style.height = "100%";
        term.open(offscreenContainer);

        // Setup input handler to send data to server
        term.onData((data) => {
          get().logUI(`${sessionId}.onData`, data);
          get().sendMessage({ type: "prompt", text: data, target: sessionId });
        });

        // Check for persisted metadata
        const metadata = get().terminalMetadata[sessionId];

        // Restore snapshot if available
        if (metadata?.snapshot) {
          get().logUI("terminal.restore_snapshot", {
            sessionId,
            length: metadata.snapshot.length,
          });
          try {
            term.write(metadata.snapshot);
          } catch (_e) {
            // Ignore snapshot write errors
          }
        }

        // Snapshot saver debounce
        const saveSnapshot = debounce(() => {
          const content = serializeAddon.serialize();
          // Limit snapshot size to avoid localStorage quotas (e.g. 100KB)
          const truncated =
            content.length > 100000 ? content.slice(-100000) : content;

          set((state) => ({
            terminalMetadata: {
              ...state.terminalMetadata,
              [sessionId]: {
                ...state.terminalMetadata[sessionId],
                snapshot: truncated,
                timestamp: Date.now(),
              },
            },
          }));
        }, 2000); // Save every 2 seconds of activity

        // Create persistent terminal object
        const persistentTerminal: PersistentTerminal = {
          sessionId,
          command,
          pid,
          terminal: term,
          fitAddon,
          serializeAddon,
          isAttached: false,
          containerRef: null,
          lastDimensions: { width: 0, height: 0 },
          customDimensions: metadata?.customDimensions,
          resizeObserver: null,
          debouncedFit: null,
          saveSnapshot,
          renderTimerRef: 0,
          lastRenderedSnapshot: "",
          hasReattached: false,
        };

        // Setup render tracking
        // NOTE: This callback intentionally mutates renderTimerRef and lastRenderedSnapshot
        // for performance. These hot-path values don't need to trigger React re-renders.
        term.onRender(() => {
          // Trigger snapshot save
          saveSnapshot();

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

        const newTerminals = new Map(get().terminals);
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

        // Cancel snapshot saver
        if (terminal.saveSnapshot) {
          terminal.saveSnapshot.cancel();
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
        get().logUI("terminal.attach_called", { sessionId });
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

        // Helper to perform the actual mounting
        const mountTerminal = () => {
          try {
            // CRITICAL CHANGE: We do NOT call terminal.open() again.
            // We simply move the ALREADY EXISTING DOM element to the new container.
            if (terminal?.terminal.element) {
              container.appendChild(terminal.terminal.element);
            } else {
              // Fallback if somehow element is missing
              terminal?.terminal.open(container);
            }

            // Immediate wake-up sequence
            try {
              // Now that it is in the DOM, we can fit and refresh
              if (typeof terminal.terminal.clearTextureAtlas === "function") {
                terminal.terminal.clearTextureAtlas();
              }

              terminal.fitAddon.fit();
              terminal.terminal.refresh(
                0,
                Math.max(0, terminal.terminal.rows - 1),
              );
              terminal.terminal.focus();
            } catch (_e) {
              // Ignore minor wake-up errors
            }

            // Send initial dimensions
            if (terminal?.terminal) {
              const { cols, rows } = terminal.terminal;
              get().sendMessage({ type: "resize", sessionId, cols, rows });
              get().logUI("terminal.resize.initial", { sessionId, cols, rows });

              // If this is the first attach (reload), request full history NOW
              // The PTY has just been resized above, so history will be formatted correctly.
              if (!terminal.hasReattached) {
                get().sendMessage({ type: "reattach_session", sessionId });

                // Update hasReattached flag immutably
                set((state) => {
                  const newTerminals = new Map(state.terminals);
                  const pt = newTerminals.get(sessionId);
                  if (pt) {
                    newTerminals.set(sessionId, { ...pt, hasReattached: true });
                  }
                  return { terminals: newTerminals };
                });
              }
            }
          } catch (e) {
            console.error(`[${sessionId}] Failed to mount terminal:`, e);
          }
        };

        // Initialize dimensions tracking with fallbacks
        const rect = container.getBoundingClientRect();
        const initialWidth = Math.floor(rect.width);
        const initialHeight = Math.floor(rect.height);

        const lastDimensions = {
          width: initialWidth || 1100,
          height: initialHeight || 750,
        };

        // Retry loop for mounting
        const mountAttempts = [0, 50, 100, 300, 1000];

        mountAttempts.forEach((delay) => {
          setTimeout(() => {
            // Check if still valid to mount
            const currentTerminal = get().terminals.get(sessionId);
            // If we are detached or attached to a different container, stop
            if (
              !currentTerminal?.isAttached ||
              currentTerminal.containerRef !== container
            )
              return;

            const currentRect = container.getBoundingClientRect();
            const w = Math.floor(currentRect.width);
            const h = Math.floor(currentRect.height);

            // Try to mount if we have size, OR if this is the last attempt (force it)
            // We force it on the last attempt to avoid permanent black screen
            if ((w > 0 && h > 0) || delay === 1000) {
              if (
                currentTerminal.terminal.element?.parentElement !== container
              ) {
                mountTerminal();
                get().logUI("terminal.mount_retry", { sessionId, delay, w, h });
              }
            }
          }, delay);
        });

        // Create debounced fit function
        const debouncedFit = debounce(() => {
          const currentTerminal = get().terminals.get(sessionId);
          if (!currentTerminal?.isAttached || !currentTerminal.containerRef)
            return;

          try {
            const currentRect =
              currentTerminal.containerRef.getBoundingClientRect();
            const currentWidth = Math.floor(currentRect.width);
            const currentHeight = Math.floor(currentRect.height);

            // CRITICAL: If container was 0x0 and now has size, MOUNT IT!
            if (currentWidth > 0 && currentHeight > 0) {
              if (
                currentTerminal.terminal.element?.parentElement !==
                currentTerminal.containerRef
              ) {
                mountTerminal();
                // Update dimensions after mount
                currentTerminal.lastDimensions = {
                  width: currentWidth,
                  height: currentHeight,
                };
                return; // fit() called inside mountTerminal
              }
            }

            // Skip if still 0
            if (currentWidth <= 0 || currentHeight <= 0) return;

            // Check if dimensions actually changed
            const widthDelta = Math.abs(
              currentWidth - currentTerminal.lastDimensions.width,
            );
            const heightDelta = Math.abs(
              currentHeight - currentTerminal.lastDimensions.height,
            );

            if (widthDelta < 2 && heightDelta < 2) return;

            // Update tracked dimensions
            currentTerminal.lastDimensions = {
              width: currentWidth,
              height: currentHeight,
            };

            // Perform fit
            currentTerminal.fitAddon.fit();
            currentTerminal.terminal.refresh(
              0,
              currentTerminal.terminal.rows - 1,
            );

            // Send resize message to server
            const { cols, rows } = currentTerminal.terminal;
            get().sendMessage({ type: "resize", sessionId, cols, rows });

            get().logUI("terminal.resize.fit", { sessionId, cols, rows });
          } catch (e) {
            console.warn("Fit failed:", e);
          }
        }, 100);

        // Setup ResizeObserver
        const resizeObserver = new ResizeObserver(() => debouncedFit());
        resizeObserver.observe(container);

        // Update terminals map immutably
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

        // Safety check: force a fit/refresh shortly after attach
        // to handle any race conditions or animation settlements
        setTimeout(() => {
          const pt = get().terminals.get(sessionId);
          if (
            pt?.isAttached &&
            pt.containerRef === container &&
            pt.lastDimensions.width > 0
          ) {
            pt.debouncedFit?.();
          }
        }, 200);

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

        // Move DOM element to hidden pool if available
        if (state.hiddenPoolRef && terminal.terminal.element) {
          state.hiddenPoolRef.appendChild(terminal.terminal.element);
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
          // Attempt to resolve ID mismatch (Legacy vs Multi-server)
          // This handles cases where the server might send back a slightly different ID format
          // or when migrating between single and multi-server modes.
          const parsed = parseSessionId(sessionId);
          let altId = "";
          const defaultServerId = get().defaultServerId;

          if (parsed.isLegacy && defaultServerId) {
            // Try upgrading legacy input "task:name" to "defaultServer:task:name"
            altId = `${defaultServerId}:${parsed.subtaskId}:${parsed.localSessionId}`;
          } else if (!parsed.isLegacy && parsed.serverId === defaultServerId) {
            // Try downgrading input "defaultServer:task:name" to legacy "task:name"
            altId = `${parsed.subtaskId}:${parsed.localSessionId}`;
          } else if (
            !parsed.isLegacy &&
            parsed.serverId === "default" &&
            defaultServerId
          ) {
            // Handle "default:task:name" -> "realDefaultId:task:name"
            altId = `${defaultServerId}:${parsed.subtaskId}:${parsed.localSessionId}`;
          }

          const altTerminal = altId ? get().terminals.get(altId) : undefined;

          if (altTerminal) {
            try {
              altTerminal.terminal.write(data);
            } catch (e) {
              console.error(
                `[${altId}] Failed to write to terminal (alt match):`,
                e,
              );
            }
            return;
          }

          console.warn(`Terminal ${sessionId} not found for write`);
          return;
        }

        // Defensive check: don't write to disposed terminals
        try {
          get().logUI(
            `${sessionId}.write`,
            data.length > 100 ? `${data.substring(0, 100)}...` : data,
          );
          terminal.terminal.write(data);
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

        // Update persistent metadata
        const newMetadata = {
          ...state.terminalMetadata,
          [sessionId]: {
            ...state.terminalMetadata[sessionId],
            customDimensions: dimensions,
          },
        };

        if (terminal) {
          const newTerminals = new Map(state.terminals);
          newTerminals.set(sessionId, {
            ...terminal,
            customDimensions: dimensions,
          });
          set({ terminals: newTerminals, terminalMetadata: newMetadata });
        } else {
          set({ terminalMetadata: newMetadata });
        }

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

        // 1. If we are already connected or connecting to THIS url, do nothing
        if (
          state.wsConnection &&
          state.wsUrl === url &&
          (state.wsConnection.readyState === WebSocket.OPEN ||
            state.wsConnection.readyState === WebSocket.CONNECTING)
        ) {
          return;
        }

        // 2. If url changed, close old connection
        if (state.wsUrl !== url && state.wsConnection) {
          state.wsConnection.close();
        }

        // Clean up any previous reconnection attempts
        if (state.reconnectTimeoutRef) {
          clearTimeout(state.reconnectTimeoutRef);
          set({ reconnectTimeoutRef: 0 });
        }

        const connect = () => {
          const ws = new WebSocket(url);

          // Set immediately to prevent race conditions from other components calling initWebSocket
          set({
            wsConnection: ws,
            wsUrl: url,
            connectionStatus: "Connecting...",
          });

          ws.addEventListener("open", () => {
            // Double check we are still the current connection
            if (get().wsConnection === ws) {
              set({
                connectionStatus: "Connected",
                reconnectAttempts: 0,
              });
              get().logUI("ws.open", url);

              // REQUEST SESSIONS ON CONNECT
              // This allows us to recover sessions after a page reload
              get().sendMessage({ type: "list_sessions" });
            }
          });

          ws.addEventListener("close", () => {
            // Only trigger reconnect if this is still the active connection
            if (get().wsConnection === ws) {
              set({
                wsConnection: null,
                connectionStatus: "Disconnected",
              });
              get().logUI("ws.close");

              // Attempt reconnect with exponential backoff
              const attempts = get().reconnectAttempts;
              if (attempts < 5) {
                const delay = Math.min(1000 * 2 ** attempts, 5000);

                set({
                  reconnectAttempts: attempts + 1,
                  connectionStatus: `Reconnecting (${attempts + 1}/5)...`,
                });

                const timeoutId = window.setTimeout(() => connect(), delay);
                set({ reconnectTimeoutRef: timeoutId });
              }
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
       * Manually request a list of active sessions from the server.
       * Useful when mounting components to ensure sync with server state.
       */
      refreshSessions: () => {
        // Just send the message - sendMessage handles broadcasting to all servers
        get().sendMessage({ type: "list_sessions" });
      },

      /**
       * Send message to server (with multi-server routing)
       */
      sendMessage: (msg: ClientMessage) => {
        const state = get();

        // If using multi-server mode (servers Map not empty), route to specific server
        if (state.servers.size > 0) {
          let targetServerId: string | null = null;

          // Extract serverId from message context using centralized parser
          if (msg.type === "prompt" && msg.target) {
            targetServerId = parseSessionId(msg.target).serverId;
          } else if (msg.type === "create_session" && msg.sessionName) {
            targetServerId = parseSessionId(msg.sessionName).serverId;
          } else if ("sessionId" in msg && typeof msg.sessionId === "string") {
            targetServerId = parseSessionId(msg.sessionId).serverId;
          }

          // Handle legacy/default server ID mapping
          if (targetServerId === "default" && state.defaultServerId) {
            targetServerId = state.defaultServerId;
          }

          // Route to specific server or broadcast
          if (
            targetServerId &&
            targetServerId !== "unknown" &&
            state.servers.has(targetServerId)
          ) {
            get().sendMessageToServer(targetServerId, msg);
          } else if (msg.type === "list_sessions") {
            // Broadcast list_sessions to all connected servers
            state.servers.forEach((server, serverId) => {
              if (server.ws?.readyState === WebSocket.OPEN) {
                get().sendMessageToServer(serverId, msg);
              }
            });
          } else if (!targetServerId && state.defaultServerId) {
            // No specific target, use default server
            get().sendMessageToServer(state.defaultServerId, msg);
          } else {
            console.warn(
              "Cannot route message: no valid serverId found and no default",
              msg,
            );
          }
        } else {
          // Backward compatibility: single-server mode
          const ws = state.wsConnection;
          if (ws && ws.readyState === WebSocket.OPEN) {
            // If creating a session with a theme, store it for later use
            if (msg.type === "create_session" && msg.theme && msg.sessionName) {
              const { sessionName, theme } = msg;
              set((state) => {
                const newPendingThemes = new Map(state.pendingThemes);
                newPendingThemes.set(sessionName, theme);
                return { pendingThemes: newPendingThemes };
              });
            }

            ws.send(JSON.stringify(msg));
            get().logUI("ws.send", msg);
          } else {
            console.warn("WebSocket not connected, cannot send message", msg);
          }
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
            get()
              .createTerminal(msg.sessionId, msg.command, msg.pid)
              .catch((e) => {
                console.error(`Failed to create terminal ${msg.sessionId}:`, e);
                get().logUI("error.create_terminal", e);
              });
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
            get().logUI("session_list.received", {
              count: msg.sessions.length,
              sessions: msg.sessions,
            });

            // Recreate terminals from server session list
            msg.sessions.forEach((session) => {
              if (!get().terminals.has(session.sessionId)) {
                get().logUI("session_list.recreating", {
                  sessionId: session.sessionId,
                });
                get()
                  .createTerminal(
                    session.sessionId,
                    session.command,
                    session.pid,
                  )
                  .catch((e) => {
                    console.error(
                      `Failed to recreate terminal ${session.sessionId}:`,
                      e,
                    );
                    get().logUI("error.recreate_terminal", e);
                  });
              } else {
                get().logUI("session_list.exists", {
                  sessionId: session.sessionId,
                });
              }
            });
            break;
          }

          case "session_reattached": {
            const terminal = get().terminals.get(msg.sessionId);
            if (terminal && msg.scrollback) {
              get().logUI("session_reattached", {
                sessionId: msg.sessionId,
                length: msg.scrollback.length,
              });
              // Clear local buffer (which might be from snapshot) and replace with authoritative server history
              terminal.terminal.reset();
              terminal.terminal.write(msg.scrollback);
            }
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

      // ============================================
      // MULTI-SERVER METHODS
      // ============================================

      /**
       * Initialize connections to multiple servers
       */
      initServers: (configs: ServerConfig[]) => {
        const state = get();

        // Set default server (first with isDefault or first in list)
        const defaultServer = configs.find((c) => c.isDefault) || configs[0];

        // Update default server ID
        if (state.defaultServerId !== (defaultServer?.id || null)) {
          set({ defaultServerId: defaultServer?.id || null });
        }

        let didInitiateConnection = false;

        // Initialize each server connection
        configs.forEach((config) => {
          const existingServer = state.servers.get(config.id);

          // Skip if already connected to this URL
          if (
            existingServer &&
            existingServer.url === config.url &&
            existingServer.ws &&
            (existingServer.ws.readyState === WebSocket.OPEN ||
              existingServer.ws.readyState === WebSocket.CONNECTING)
          ) {
            // Update metadata (name, color) even if not reconnecting
            if (
              existingServer.name !== config.name ||
              existingServer.color !== config.color
            ) {
              const newServers = new Map(state.servers);
              newServers.set(config.id, {
                ...existingServer,
                name: config.name,
                color: config.color,
              });
              set({ servers: newServers });
            }
            return;
          }

          // Close old connection if URL changed
          if (
            existingServer &&
            existingServer.url !== config.url &&
            existingServer.ws
          ) {
            existingServer.ws.close();
          }

          // Initialize new connection
          get()._initServerConnection(config);
          didInitiateConnection = true;
        });

        // Clean up servers no longer in config
        const configIds = new Set(configs.map((c) => c.id));
        state.servers.forEach((_server, serverId) => {
          if (!configIds.has(serverId)) {
            get().closeServer(serverId);
          }
        });

        // Only set connecting status if we actually started a connection
        if (didInitiateConnection) {
          set({ connectionStatus: "Connecting..." });
        }
      },

      /**
       * Internal: Initialize a single server connection with auto-reconnect
       */
      _initServerConnection: (config: ServerConfig) => {
        // Clean up any previous reconnection attempts
        const existingServer = get().servers.get(config.id);
        if (existingServer?.reconnectTimeoutRef) {
          clearTimeout(existingServer.reconnectTimeoutRef);
        }

        const connect = () => {
          const ws = new WebSocket(config.url);

          // Create server connection state
          const serverConnection: ServerConnection = {
            id: config.id,
            name: config.name,
            url: config.url,
            color: config.color,
            ws,
            status: "connecting",
            reconnectAttempts: 0,
            reconnectTimeoutRef: 0,
          };

          // Set immediately to prevent race conditions
          set((state) => {
            const newServers = new Map(state.servers);
            newServers.set(config.id, serverConnection);
            return { servers: newServers };
          });

          ws.addEventListener("open", () => {
            const currentServer = get().servers.get(config.id);
            // Double check we are still the current connection
            if (currentServer?.ws === ws) {
              set((state) => {
                const newServers = new Map(state.servers);
                const server = newServers.get(config.id);
                if (server) {
                  server.status = "connected";
                  server.reconnectAttempts = 0;
                }
                // Backward compatibility: update global connectionStatus
                const hasConnected = Array.from(newServers.values()).some(
                  (s) => s.status === "connected",
                );
                return {
                  servers: newServers,
                  connectionStatus: hasConnected
                    ? "Connected"
                    : "Connecting...",
                };
              });

              get().logUI("ws.open", { serverId: config.id, url: config.url });

              // Request sessions on connect
              get().sendMessageToServer(config.id, { type: "list_sessions" });
            }
          });

          ws.addEventListener("close", () => {
            const currentServer = get().servers.get(config.id);
            // Only trigger reconnect if this is still the active connection
            if (currentServer?.ws === ws) {
              set((state) => {
                const newServers = new Map(state.servers);
                const server = newServers.get(config.id);
                if (server) {
                  server.ws = null;
                  server.status = "disconnected";
                }
                // Backward compatibility: update global connectionStatus
                const hasConnected = Array.from(newServers.values()).some(
                  (s) => s.status === "connected",
                );
                const allDisconnected = Array.from(newServers.values()).every(
                  (s) => s.status === "disconnected",
                );
                return {
                  servers: newServers,
                  connectionStatus: hasConnected
                    ? "Connected"
                    : allDisconnected
                      ? "Disconnected"
                      : "Connecting...",
                };
              });

              get().logUI("ws.close", { serverId: config.id });

              // Attempt reconnect with exponential backoff
              const server = get().servers.get(config.id);
              if (server && server.reconnectAttempts < 5) {
                const delay = Math.min(
                  1000 * 2 ** server.reconnectAttempts,
                  5000,
                );

                set((state) => {
                  const newServers = new Map(state.servers);
                  const s = newServers.get(config.id);
                  if (s) {
                    s.reconnectAttempts += 1;
                    s.status = "connecting";
                  }
                  // Backward compatibility: update global connectionStatus
                  const hasConnected = Array.from(newServers.values()).some(
                    (srv) => srv.status === "connected",
                  );
                  return {
                    servers: newServers,
                    connectionStatus: hasConnected
                      ? "Connected"
                      : `Reconnecting (${s?.reconnectAttempts ?? 0}/5)...`,
                  };
                });

                const timeoutId = window.setTimeout(() => connect(), delay);

                set((state) => {
                  const newServers = new Map(state.servers);
                  const s = newServers.get(config.id);
                  if (s) {
                    s.reconnectTimeoutRef = timeoutId;
                  }
                  return { servers: newServers };
                });
              }
            }
          });

          ws.addEventListener("error", () => {
            set((state) => {
              const newServers = new Map(state.servers);
              const server = newServers.get(config.id);
              if (server) {
                server.status = "error";
              }
              // Backward compatibility: update global connectionStatus
              const hasConnected = Array.from(newServers.values()).some(
                (s) => s.status === "connected",
              );
              return {
                servers: newServers,
                connectionStatus: hasConnected ? "Connected" : "Error",
              };
            });
            get().logUI("ws.error", { serverId: config.id });
          });

          ws.addEventListener("message", (event) => {
            try {
              const msg = JSON.parse(event.data) as ServerMessage;
              get().logUI("ws.message", { serverId: config.id, msg });
              get().handleMessage(msg);
            } catch (e) {
              console.error("Bad message", e, event.data);
            }
          });
        };

        connect();
      },

      /**
       * Close a specific server connection
       */
      closeServer: (serverId: string) => {
        const server = get().servers.get(serverId);
        if (!server) return;

        // Clear reconnect timeout
        if (server.reconnectTimeoutRef) {
          clearTimeout(server.reconnectTimeoutRef);
        }

        // Close connection
        if (server.ws) {
          server.ws.close();
        }

        // Remove from servers map
        set((state) => {
          const newServers = new Map(state.servers);
          newServers.delete(serverId);
          return { servers: newServers };
        });
      },

      /**
       * Send message to a specific server
       */
      sendMessageToServer: (serverId: string, msg: ClientMessage) => {
        const server = get().servers.get(serverId);
        if (!server?.ws || server.ws.readyState !== WebSocket.OPEN) {
          console.warn(`Cannot send to ${serverId}: not connected`, msg);
          return;
        }

        // If creating a session with a theme, store it for later use
        if (msg.type === "create_session" && msg.theme && msg.sessionName) {
          const { sessionName, theme } = msg;
          set((state) => {
            const newPendingThemes = new Map(state.pendingThemes);
            newPendingThemes.set(sessionName, theme);
            return { pendingThemes: newPendingThemes };
          });
        }

        server.ws.send(JSON.stringify(msg));
        get().logUI("ws.send", { serverId, msg });
      },

      /**
       * Get server connection state
       */
      getServerConnection: (serverId: string) => {
        return get().servers.get(serverId);
      },
    }),
    {
      name: "terminal-storage",
      storage: createJSONStorage(() => localStorage),
      // ONLY persist terminalMetadata.
      // terminals Map contains non-serializable objects (xterm instances)
      partialize: (state) => ({
        terminalMetadata: state.terminalMetadata,
      }),
    },
  ),
);

if (typeof window !== "undefined") {
  const w = window as Window & {
    __terminalStore?: typeof useTerminalStore;
  };
  if (!w.__terminalStore) {
    w.__terminalStore = useTerminalStore;
  }
}
