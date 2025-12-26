Multi-Server Terminal Support Implementation Plan

Overview

Enable distributed task execution across multiple computers in a network by extending the terminal module from single-server to multi-server
architecture. Each computer runs its own PTY server instance, and the client UI connects to all servers simultaneously.

User Requirements

- Architecture: Multiple servers (one per computer), unified UI
- Use Case: Distributed task execution - run commands across multiple machines or distribute workload
- Backward Compatibility: Existing single-server usage must continue to work

Current Architecture (Single Server)

Connection: One WebSocket to one server
SessionID Format: "${subtaskId}:${sessionName}" (e.g., "task-123:bash-1")
State: Single wsConnection and wsUrl in store
UI: No server selection, assumes single target

Target Architecture (Multi-Server)

Connection: Map of WebSocket connections Map<serverId, WebSocket>
SessionID Format: "${serverId}:${subtaskId}:${sessionName}" (e.g., "macbook:task-123:bash-1")
State: Per-server connection management with individual reconnection logic
UI: Server selector, server badges on terminals, connection status per server

 ---
Implementation Strategy

Core Design Decisions

1. SessionID Strategy: Prefix sessionId with serverId to maintain uniqueness and enable routing
- Format: "${serverId}:${subtaskId}:${sessionName}"
- Example: "macbook:task-123:bash-1"
- Rationale: Leverages existing Map-based storage, easy serverId extraction
2. Connection Initialization: Eager - initialize all server connections when component mounts
- Simpler mental model, immediate connection status visibility
- Reconnection logic handles failures gracefully
3. Message Routing: Extract serverId from sessionId/target and route to appropriate WebSocket
- No changes to server protocol needed
- Clean separation of concerns
4. Backward Compatibility: Support both servers: ServerConfig[] and wsUrl: string props
- Convert single wsUrl to default ServerConfig internally
- Existing code continues to work unchanged

 ---
Modular Architecture: Presentational vs Container Components

Current Structure (Tightly Coupled)

- Components like SessionControls, Terminal, TerminalModule mix presentation and business logic
- Direct Zustand store access throughout components
- State management scattered across UI components
- Hard to test, tightly coupled, difficult to reuse

Target Structure (Separation of Concerns)

Presentational Components (Pure UI)

Characteristics:
- No store access, no business logic
- Receive all data via props
- Emit events via callback props
- Easy to test with mock props
- Reusable in different contexts

New Components:
1. ServerSelectorView - Pure dropdown for server selection
   interface ServerSelectorViewProps {
   servers: ServerConfig[];
   selectedServerId: string;
   onServerChange: (serverId: string) => void;
   }
2. SessionControlsView - Pure form UI
   interface SessionControlsViewProps {
   servers: ServerConfig[];
   sessions: SessionInfo[];
   selectedServerId: string;
   selectedTheme: string;
   onCreateSession: (command: string, args?: string[], ...) => void;
   onDestroySession: (sessionId: string) => void;
   onServerChange: (serverId: string) => void;
   onThemeChange: (theme: string) => void;
   }
3. TerminalHeaderView - Pure header with server badge
   interface TerminalHeaderViewProps {
   sessionId: string;
   serverName: string;
   serverColor?: string;
   onRefresh: () => void;
   }
4. TerminalView - Pure xterm container
   interface TerminalViewProps {
   sessionId: string;
   header: React.ReactNode; // Receives header as prop
   onMount: (container: HTMLDivElement) => void;
   onUnmount: () => void;
   }

Container Components (Business Logic)

Characteristics:
- Connect to Zustand store via hooks
- Handle state management and side effects
- Pass data down to presentational components
- Handle user actions and call store methods
- Contain minimal UI, mostly composition

New Components:
1. SessionControlsContainer
- Connects to store: useTerminalStore
- Manages local UI state (selectedServerId, selectedTheme)
- Handles session creation/destruction logic
- Renders <SessionControlsView /> with data
2. TerminalContainer
- Connects to store for terminal lifecycle
- Manages attach/detach logic
- Handles refresh actions
- Composes <TerminalHeaderView /> and <TerminalView />
3. ServerStatusContainer (New)
- Displays connection status for all servers
- Connects to store for server status
- Handles reconnection triggers

File Structure

src/modules/terminal-module/
├── components/
│   ├── presentational/          # NEW - Pure UI components
│   │   ├── ServerSelectorView.tsx
│   │   ├── SessionControlsView.tsx
│   │   ├── TerminalHeaderView.tsx
│   │   └── TerminalView.tsx
│   │
│   ├── containers/              # NEW - Logic components
│   │   ├── SessionControlsContainer.tsx
│   │   ├── TerminalContainer.tsx
│   │   └── ServerStatusContainer.tsx
│   │
│   └── [legacy - to be refactored]
│       ├── SessionControls.tsx  # Will become SessionControlsContainer
│       ├── Terminal.tsx         # Will become TerminalContainer
│       └── TerminalsContainer.tsx
│
├── store/
│   └── useTerminalStore.ts      # Business logic only, no UI
│
├── hooks/                        # NEW - Custom hooks for logic reuse
│   ├── useServerSelection.ts    # Server selection logic
│   ├── useTerminalLifecycle.ts  # Terminal attach/detach logic
│   └── useSessionCreation.ts    # Session creation logic
│
└── TerminalModule.tsx            # Main orchestrator


Benefits

1. Testability: Presentational components tested with simple prop mocks
2. Reusability: UI components can be reused in different contexts (e.g., mobile app, electron)
3. Maintainability: Clear separation between "what to show" and "how it works"
4. Performance: Easier to optimize re-renders (React.memo on presentational components)
5. Developer Experience: Easier to understand data flow, clearer responsibilities

 ---
Implementation Phases

Phase 1: Store Infrastructure (Foundation)

File: src/modules/terminal-module/store/useTerminalStore.ts

Changes:
1. Add new state structure:
   interface ServerConnection {
   id: string;
   name: string;
   url: string;
   color?: string;
   ws: WebSocket | null;
   status: 'connected' | 'connecting' | 'disconnected' | 'error';
   reconnectAttempts: number;
   reconnectTimeoutRef: number;
   }

// In store state (lines 90-100):
servers: Map<string, ServerConnection>;
defaultServerId: string | null;

// Keep for backward compatibility (deprecated):
wsConnection: WebSocket | null;
wsUrl: string | null;

2. Implement new methods:
- initServers(configs: ServerConfig[]) - Initialize all server connections
- closeServer(serverId: string) - Close specific server connection
- sendMessageToServer(serverId: string, msg: ClientMessage) - Send to specific server
- getServerConnection(serverId: string) - Get server state
3. Per-server reconnection logic:
- Migrate existing exponential backoff logic (lines 831-863) to per-server
- Each server maintains independent reconnection state

Lines to Modify: 90-133 (state), 765-887 (connection management)

Phase 2: Message Routing

File: src/modules/terminal-module/store/useTerminalStore.ts

Changes:
1. Update sendMessage (lines 903-921) to route based on serverId:
   sendMessage: (msg: ClientMessage) => {
   let targetServerId: string | null = null;

// Extract serverId from message context
if (msg.type === 'prompt' && msg.target) {
targetServerId = msg.target.split(':')[0];
} else if (msg.type === 'create_session' && msg.sessionName) {
targetServerId = msg.sessionName.split(':')[0];
} else if ('sessionId' in msg && msg.sessionId) {
targetServerId = msg.sessionId.split(':')[0];
}

// Route to specific server
if (targetServerId) {
get().sendMessageToServer(targetServerId, msg);
} else {
console.warn('Cannot route message without serverId:', msg);
}
}

2. Handle broadcast scenarios:
- list_sessions → send to all connected servers
- prompt without target → route based on context

Lines to Modify: 903-921 (sendMessage)

Phase 3: Type Definitions & Props

Files:
- src/modules/terminal-module/types/messages.ts
- src/modules/terminal-module/TerminalModule.tsx

Changes:
1. Add to types/messages.ts:
   export interface ServerConfig {
   id: string;           // "macbook", "linux-vm", "desktop-01"
   name: string;         // "MacBook Pro", "Linux VM"
   url: string;          // "ws://192.168.1.100:3001/ws"
   isDefault?: boolean;
   color?: string;       // For UI badges: "#3b82f6"
   }

export type ConnectionStatus = 'connected' | 'connecting' | 'disconnected' | 'error';

2. Update TerminalModuleProps (lines 12-60):
   export interface TerminalModuleProps {
   // Multi-server mode
   servers?: ServerConfig[];

// Single-server mode (backward compatibility)
wsUrl?: string;

// ... other props unchanged
}

3. Add validation in TerminalModule:
   // Convert wsUrl to servers array for backward compat
   const serverConfigs = servers || [
   { id: 'default', name: 'Server', url: wsUrl!, isDefault: true }
   ];

useEffect(() => {
initServers(serverConfigs);
}, [serverConfigs, initServers]);

Lines to Modify:
- messages.ts: Add interfaces (~20 lines)
- TerminalModule.tsx: 12-60 (props), 82-110 (init logic)

Phase 4: Session Creation with Server Targeting

Files:
- src/modules/terminal-module/TerminalModule.tsx
- src/modules/terminal-module/components/SessionControls.tsx

Changes:
1. Update handleCreateSession (lines 131-155):
   const handleCreateSession = useCallback(
   (
   command: string,
   args?: string[],
   sessionName?: string,
   cwd?: string,
   theme?: TerminalTheme,
   serverId?: string, // NEW parameter
   ) => {
   const targetServerId = serverId || defaultServerId;
   if (!targetServerId) {
   console.error('No server available');
   return;
   }

   // Build sessionName: "serverId:subtaskId:baseName"
   const baseName = sessionName?.trim() || "";
   const namespacedSessionName = baseName
   ? `${targetServerId}:${subtaskId}:${baseName}`
   : `${targetServerId}:${subtaskId}:`;

   sendMessage({
   type: "create_session",
   command,
   args,
   sessionName: namespacedSessionName,
   cwd,
   theme,
   });
   },
   [sendMessage, subtaskId, defaultServerId],
   );

2. Update SessionControls props to include servers list
3. Update onCreateSession callback signature

Lines to Modify:
- TerminalModule.tsx: 131-155 (handleCreateSession)
- SessionControls.tsx: Props interface, callback usage

Phase 5: Presentational Components (Pure UI)

New Files:
- src/modules/terminal-module/components/presentational/ServerSelectorView.tsx
- src/modules/terminal-module/components/presentational/TerminalHeaderView.tsx
- src/modules/terminal-module/components/presentational/SessionControlsView.tsx

Implementation:
1. Create ServerSelectorView - Pure dropdown component:
   export interface ServerSelectorViewProps {
   servers: ServerConfig[];
   selectedServerId: string;
   onServerChange: (serverId: string) => void;
   disabled?: boolean;
   }

export function ServerSelectorView({
servers,
selectedServerId,
onServerChange,
disabled
}: ServerSelectorViewProps) {
return (
<div className="server-selector">
<label htmlFor="server-select">Server:</label>
<select
id="server-select"
value={selectedServerId}
onChange={(e) => onServerChange(e.target.value)}
disabled={disabled}
className="server-select"
>
{servers.map(server => (
<option key={server.id} value={server.id}>
{server.name}
</option>
))}
</select>
</div>
);
}

2. Create TerminalHeaderView - Pure header with server badge:
   export interface TerminalHeaderViewProps {
   sessionId: string;
   serverName: string;
   serverColor?: string;
   onRefresh: () => void;
   }

export function TerminalHeaderView({
sessionId,
serverName,
serverColor,
onRefresh
}: TerminalHeaderViewProps) {
return (
<div className="terminal-header flex items-center justify-between px-2">
<div className="flex items-center gap-2">
<span
className="server-badge text-[10px] px-1.5 py-0.5 rounded"
style={{ backgroundColor: serverColor || '#6b7280' }}
title={serverName}
>
{serverName}
</span>
<div className="terminal-label text-[10px] font-mono">
{sessionId}
</div>
</div>
<button onClick={onRefresh} className="terminal-refresh-btn">
↻
</button>
</div>
);
}

3. Create SessionControlsView - Extract UI from SessionControls:
- Move all JSX to this component
- Receive all data via props (servers, sessions, selectedServerId, etc.)
- Emit events via callbacks (onCreateSession, onServerChange, etc.)
- No Zustand hooks, no business logic

Phase 6: Container Components (Business Logic)

New Files:
- src/modules/terminal-module/components/containers/SessionControlsContainer.tsx
- src/modules/terminal-module/components/containers/TerminalContainer.tsx

Implementation:
1. Create SessionControlsContainer:
   export function SessionControlsContainer() {
   // Connect to store
   const servers = useTerminalStore(state => Array.from(state.servers.values()));
   const sessions = useTerminalStore(state => state.getTerminalsForSubtask(subtaskId));
   const sendMessage = useTerminalStore(state => state.sendMessage);

// Local UI state
const [selectedServerId, setSelectedServerId] = useState<string>('');
const [selectedTheme, setSelectedTheme] = useState<string>('default');

// Business logic
const handleCreateSession = useCallback((command: string, args?: string[], ...) => {
const targetServerId = selectedServerId || getDefaultServerId(servers);
const namespacedSessionName = `${targetServerId}:${subtaskId}:${sessionName}`;

     sendMessage({
       type: "create_session",
       command,
       args,
       sessionName: namespacedSessionName,
       cwd,
       theme,
     });
}, [selectedServerId, sendMessage, subtaskId]);

const handleDestroySession = useCallback((sessionId: string) => {
sendMessage({ type: "destroy_session", sessionId });
}, [sendMessage]);

// Render presentational component with data
return (
<SessionControlsView
servers={servers}
sessions={sessions}
selectedServerId={selectedServerId}
selectedTheme={selectedTheme}
onCreateSession={handleCreateSession}
onDestroySession={handleDestroySession}
onServerChange={setSelectedServerId}
onThemeChange={setSelectedTheme}
/>
);
}

2. Create TerminalContainer:
   export function TerminalContainer({ sessionId }: { sessionId: string }) {
   // Extract serverId from sessionId
   const serverId = sessionId.split(':')[0];

// Connect to store
const serverConfig = useTerminalStore(state => state.servers.get(serverId));
const attachTerminal = useTerminalStore(state => state.attachTerminal);
const detachTerminal = useTerminalStore(state => state.detachTerminal);
const refreshTerminal = useTerminalStore(state => state.refreshTerminal);

const containerRef = useRef<HTMLDivElement>(null);

// Lifecycle: attach/detach
useEffect(() => {
if (containerRef.current) {
attachTerminal(sessionId, containerRef.current);
}
return () => detachTerminal(sessionId);
}, [sessionId, attachTerminal, detachTerminal]);

// Render presentational components
const header = (
<TerminalHeaderView
sessionId={sessionId}
serverName={serverConfig?.name || serverId}
serverColor={serverConfig?.color}
onRefresh={() => refreshTerminal(sessionId)}
/>
);

return (
<div className="terminal-wrapper">
{header}
<div className="terminal" ref={containerRef} />
</div>
);
}

3. Refactor existing components:
- SessionControls.tsx → becomes SessionControlsContainer.tsx (or rewrite to use container)
- Terminal.tsx → becomes TerminalContainer.tsx (or rewrite to use container)

Lines to Create: New files, ~200-300 lines total

Phase 7: Styling

File: src/modules/terminal-module/styles/terminal-module.css

Add CSS:
/* Server selector */
.terminal-module .server-selector {
display: flex;
align-items: center;
gap: 0.5rem;
margin-bottom: 0.5rem;
}

.terminal-module .server-select {
padding: 0.25rem 0.5rem;
border-radius: 4px;
border: 1px solid #374151;
background: #111827;
color: #e5e7eb;
font-size: 12px;
font-family: "Menlo", "Monaco", "Courier New", monospace;
cursor: pointer;
}

/* Server badge */
.terminal-module .server-badge {
display: inline-block;
font-weight: 600;
color: white;
text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

 ---
Critical Files to Modify and Create

Files to Modify

1. src/modules/terminal-module/store/useTerminalStore.ts (1034 lines)
- Lines 90-133: Add server state structure
- Lines 765-887: Replace single WebSocket with multi-server management
- Lines 903-921: Update message routing
2. src/modules/terminal-module/types/messages.ts (53 lines)
- Add ServerConfig interface
- Add ConnectionStatus type
3. src/modules/terminal-module/TerminalModule.tsx (222 lines)
- Lines 12-60: Update props interface
- Lines 82-110: Update initialization
- Lines 131-155: Update session creation
4. src/modules/terminal-module/styles/terminal-module.css
- Add server selector and badge styles

Files to Create (Modular Architecture)

Presentational Components (Pure UI)

5. src/modules/terminal-module/components/presentational/ServerSelectorView.tsx (NEW)
- Pure dropdown for server selection
- ~40 lines
6. src/modules/terminal-module/components/presentational/TerminalHeaderView.tsx (NEW)
- Pure header with server badge and refresh button
- ~50 lines
7. src/modules/terminal-module/components/presentational/SessionControlsView.tsx (NEW)
- Pure form UI extracted from SessionControls
- ~180 lines (JSX from current SessionControls)

Container Components (Business Logic)

8. src/modules/terminal-module/components/containers/SessionControlsContainer.tsx (NEW)
- Connects to store, manages local state
- Handles session creation/destruction logic
- Renders SessionControlsView
- ~100 lines
9. src/modules/terminal-module/components/containers/TerminalContainer.tsx (NEW)
- Connects to store for terminal lifecycle
- Manages attach/detach
- Composes header and terminal view
- ~60 lines
10. src/modules/terminal-module/components/containers/ServerStatusContainer.tsx (NEW - Optional)
- Displays connection status for all servers
- ~40 lines

Files to Refactor/Deprecate (Gradual Migration)

- SessionControls.tsx → Refactor to use SessionControlsContainer or replace
- Terminal.tsx → Refactor to use TerminalContainer or replace
- TerminalsContainer.tsx → May need updates to use new containers

 ---
Edge Cases & Error Handling

Server Disconnection

- Scenario: One server disconnects while others work
- Handling: Per-server reconnection logic, UI shows degraded state, other servers continue
- Implementation: Existing reconnection pattern applied per-server

Invalid SessionID Format

- Scenario: Server returns sessionId without serverId prefix
- Handling: Fuzzy matching (existing logic at line 681), log warning but create terminal

No Server Selected

- Scenario: User tries to create session without selecting server
- Handling: Use defaultServerId (first server with isDefault: true or first in list)

Server Added/Removed Dynamically

- Scenario: Server list changes while component mounted
- Handling: Watch servers prop, close removed connections, initialize new ones

Broadcast Without Connected Servers

- Scenario: All servers disconnected when sending broadcast
- Handling: Show warning, don't send, retry when reconnected

 ---
Testing Strategy

Manual Testing Checklist

1. Backward Compatibility:
- Pass only wsUrl prop, verify works as before
- Create sessions, verify sessionId format unchanged for single server
2. Multi-Server Basic:
- Start 2 PTY servers on different ports (3001, 3002)
- Pass servers array with both
- Verify both connections established
- Create session on Server A, verify appears with badge
- Create session on Server B, verify appears with different badge
3. Server Selection:
- Use dropdown to select Server A
- Create session, verify it goes to Server A
- Switch to Server B, create session
- Verify sessions isolated per server
4. Server Failure Recovery:
- Stop Server A (kill process)
- Verify Server B continues working
- Verify UI shows Server A disconnected
- Restart Server A
- Verify reconnection successful
- Verify can create sessions again on Server A
5. Distributed Workload (Future):
- Create same command on 3 servers
- Send input to all
- Verify all execute

 ---
Example Usage

Configuration Example

<TerminalModule
servers={[
{
id: "macbook",
name: "MacBook Pro",
url: "ws://192.168.1.100:3001/ws",
isDefault: true,
color: "#3b82f6" // blue
},
{
id: "linux-vm",
name: "Linux Development VM",
url: "ws://192.168.1.101:3001/ws",
color: "#10b981" // green
},
{
id: "desktop",
name: "Windows Desktop",
url: "ws://192.168.1.102:3001/ws",
color: "#8b5cf6" // purple
}
]}
subtaskId="task-123"
showHeader={true}
showSessionControls={true}
/>

SessionID Examples

- "macbook:task-123:bash-1" → Session on MacBook
- "linux-vm:task-123:claude-debug" → Session on Linux VM
- "desktop:task-456:" → Auto-named session on Windows Desktop

 ---
Future Enhancements (Out of Scope)

Phase 8: Multi-Server Presets (Optional)

- Extend SessionPreset interface with serverIds?: string[]
- Add distribution modes: "all", "round-robin", "specific"
- Create preset that runs on multiple servers simultaneously

Phase 9: Advanced Features (Optional)

- Dynamic server discovery (mDNS/Bonjour)
- Load balancing across servers
- Health-based routing
- Cross-server coordination
- Per-server authentication

 ---
Implementation Order

1. ✅ Phase 1: Store infrastructure (foundation for everything)
2. ✅ Phase 2: Message routing (critical path)
3. ✅ Phase 3: Type definitions & backward compat (safety)
4. ✅ Phase 4: Session creation with targeting (core feature)
5. ✅ Phase 5: Server selection UI (user-facing)
6. ✅ Phase 6: Server badges (visibility)
7. ✅ Phase 7: Styling (polish)

Estimated effort: ~4-6 hours for core functionality (Phases 1-7)

 ---
Success Criteria

- ✅ Can connect to multiple servers simultaneously
- ✅ Can select which server to create session on
- ✅ Each terminal clearly shows which server it's on
- ✅ Sessions on different servers are isolated
- ✅ Server disconnection doesn't affect other servers
- ✅ Backward compatibility: single wsUrl prop still works
- ✅ No breaking changes to existing server protocol