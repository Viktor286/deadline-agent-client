/**
 * Terminal Module - Public API
 *
 * A self-contained, pluggable terminal management module for React applications.
 * Supports dynamic PTY session creation, WebSocket communication, and full terminal control.
 *
 * @example
 * ```tsx
 * // Simple usage - just drop it in
 * import { TerminalModule } from './terminal-module';
 *
 * function App() {
 *   return <TerminalModule wsUrl="ws://localhost:3001/ws" />;
 * }
 * ```
 *
 * @example
 * ```tsx
 * // Advanced usage - custom configuration
 * import { TerminalModule } from './terminal-module';
 *
 * function App() {
 *   return (
 *     <TerminalModule
 *       wsUrl="ws://localhost:3001/ws"
 *       showHeader={true}
 *       showSessionControls={true}
 *       showPromptArea={true}
 *       onConnectionStatusChange={(status) => console.log('Connection:', status)}
 *       onSessionCreated={(id, cmd, pid) => console.log('Session created:', id)}
 *       onSessionDestroyed={(id, reason) => console.log('Session destroyed:', id)}
 *     />
 *   );
 * }
 * ```
 *
 * @example
 * ```tsx
 * // Expert usage - use hooks directly for custom UI
 * import { useSessionManager, useWebSocket } from './terminal-module';
 *
 * function CustomTerminalApp() {
 *   const { logUI } = useDebugLogger();
 *   const { terminals, handleMessage, setTerminalRef } = useSessionManager(logUI);
 *   const { status, send } = useWebSocket("ws://localhost:3001/ws", handleMessage);
 *
 *   // Build your own UI with these hooks
 *   return <YourCustomUI />;
 * }
 * ```
 */

export { ButtonRow } from "./components/ButtonRow";
export { PromptArea } from "./components/PromptArea";
// Components for custom composition
export { SessionControls } from "./components/SessionControls";
export { Terminal } from "./components/Terminal";
export { TerminalsContainer } from "./components/TerminalsContainer";
export { useDebugLogger } from "./hooks/useDebugLogger";
// Hooks for advanced usage
export { useSessionManager } from "./hooks/useSessionManager";
export { type TerminalHandle, useTerminal } from "./hooks/useTerminal";
export {
  type UseTerminalResizeReturn,
  useTerminalResize,
} from "./hooks/useTerminalResize";
export { useWebSocket } from "./hooks/useWebSocket";
// Main component export
export {
  TerminalModule,
  TerminalModule as default,
  type TerminalModuleProps,
} from "./TerminalModule";
// Types
export type {
  ClientMessage,
  ServerMessage,
} from "./types/messages";
// Utilities
export { parseEscapeSequences } from "./utils/escapeSequences";
export { specialKeys } from "./utils/specialKeys";
