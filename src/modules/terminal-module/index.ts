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

// Main component export
export { TerminalModule, type TerminalModuleProps } from './TerminalModule';
export { TerminalModule as default } from './TerminalModule';

// Hooks for advanced usage
export { useSessionManager } from './hooks/useSessionManager';
export { useWebSocket } from './hooks/useWebSocket';
export { useTerminal, type TerminalHandle } from './hooks/useTerminal';
export { useDebugLogger } from './hooks/useDebugLogger';
export { useTerminalResize, type UseTerminalResizeReturn } from './hooks/useTerminalResize';

// Components for custom composition
export { Header } from './components/Header';
export { SessionControls } from './components/SessionControls';
export { PromptArea } from './components/PromptArea';
export { Terminal } from './components/Terminal';
export { TerminalsContainer } from './components/TerminalsContainer';
export { ButtonRow } from './components/ButtonRow';

// Utilities
export { parseEscapeSequences } from './utils/escapeSequences';
export { specialKeys } from './utils/specialKeys';

// Types
export type {
  ClientMessage,
  ServerMessage
} from './types/messages';
