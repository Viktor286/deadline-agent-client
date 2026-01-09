# Terminal Module

A self-contained, pluggable React component for managing multiple PTY terminal sessions with WebSocket communication. Designed to be easily integrated into any React application without npm packaging.

## Features

- **Drop-in Integration**: Copy the module folder and start using it
- **Zero Configuration**: Works out of the box with sensible defaults
- **Fully Customizable**: Expose all components and hooks for advanced use cases
- **TypeScript Native**: Full type safety and IntelliSense support
- **SOLID Architecture**: Clean, maintainable, professional code structure
- **Self-Contained Styles**: No CSS conflicts with your existing app

## Quick Start

### 1. Copy the Module

Copy the entire `terminal-module` folder into your React project:

```bash
cp -r terminal-module /path/to/your/react-app/src/
```

### 2. Use It

```tsx
import { TerminalModule } from './terminal-module';

function App() {
  return <TerminalModule wsUrl="ws://localhost:3001/ws" />;
}
```

That's it! The module is fully self-contained.

## Installation

### Dependencies

The module requires these peer dependencies:

```json
{
  "react": "^18.0.0",
  "@xterm/xterm": "^5.3.0",
  "@xterm/addon-fit": "^0.10.0",
  "tailwindcss": "^4.0.0"
}
```

**Important**: This module assumes Tailwind CSS v4 is available in your project for base styling.

If you don't have the required dependencies:

```bash
npm install @xterm/xterm @xterm/addon-fit tailwindcss@^4.0.0
```

### File Structure

```
your-react-app/
└── src/
    └── terminal-module/          # Copy this folder
        ├── index.ts              # Public API exports
        ├── TerminalModule.tsx    # Main component
        ├── components/           # UI components
        ├── hooks/                # React hooks
        ├── utils/                # Utility functions
        ├── types/                # TypeScript types
        ├── styles/               # Self-contained CSS
        └── README.md             # This file
```

## Usage Examples

### Basic Usage

```tsx
import { TerminalModule } from './terminal-module';

function App() {
  return (
    <div style={{ height: '100vh' }}>
      <TerminalModule wsUrl="ws://localhost:3001/ws" />
    </div>
  );
}
```

### With Callbacks

```tsx
import { TerminalModule } from './terminal-module';

function App() {
  return (
    <TerminalModule
      wsUrl="ws://localhost:3001/ws"
      onConnectionStatusChange={(status) => {
        console.log('Connection status:', status);
      }}
      onSessionCreated={(sessionId, command, pid) => {
        console.log('New session:', { sessionId, command, pid });
      }}
      onSessionDestroyed={(sessionId, reason) => {
        console.log('Session ended:', { sessionId, reason });
      }}
    />
  );
}
```

### Custom Layout

Hide specific parts of the UI:

```tsx
import { TerminalModule } from './terminal-module';

function App() {
  return (
    <TerminalModule
      wsUrl="ws://localhost:3001/ws"
      showHeader={false}           // Hide connection status header
      showExtendedSessionControls={true}   // Show session management UI
      showPromptArea={true}        // Show broadcast input area
      className="my-custom-class"  // Add custom CSS class
    />
  );
}
```

### Advanced: Custom UI with Hooks

Build your own UI using the exposed hooks:

```tsx
import {
  useSessionManager,
  useWebSocket,
  useDebugLogger,
  SessionControls,
  TerminalsContainer
} from './terminal-module';

function CustomTerminalApp() {
  const { logUI } = useDebugLogger();
  const { terminals, handleMessage, setTerminalRef } = useSessionManager(logUI);
  const { status, send } = useWebSocket("ws://localhost:3001/ws", handleMessage);

  const createSession = (command: string) => {
    send({ type: "create_session", command });
  };

  const destroySession = (sessionId: string) => {
    send({ type: "destroy_session", sessionId });
  };

  return (
    <div className="my-custom-layout">
      <h1>My Terminal App - {status}</h1>

      <SessionControls
        terminals={terminals}
        onCreateSession={createSession}
        onDestroySession={destroySession}
      />

      <TerminalsContainer
        terminals={terminals}
        onTerminalData={(sessionId, data) => {
          send({ type: "prompt", text: data, target: sessionId });
        }}
        onTerminalRef={setTerminalRef}
      />
    </div>
  );
}
```

## API Reference

### `<TerminalModule>`

Main component that encapsulates all terminal functionality.

#### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `wsUrl` | `string` | **Required** | WebSocket server URL (e.g., `"ws://localhost:3001/ws"`) |
| `showHeader` | `boolean` | `true` | Show/hide connection status header |
| `showExtendedSessionControls` | `boolean` | `true` | Show/hide session management UI |
| `showPromptArea` | `boolean` | `true` | Show/hide broadcast input area |
| `className` | `string` | `""` | Custom CSS class for the container |
| `onConnectionStatusChange` | `(status: string) => void` | - | Callback when connection status changes |
| `onSessionCreated` | `(sessionId: string, command: string, pid: number) => void` | - | Callback when session is created |
| `onSessionDestroyed` | `(sessionId: string, reason: string) => void` | - | Callback when session is destroyed |

### Hooks

#### `useSessionManager(logUI)`

Manages terminal session state and message routing.

**Returns:**
```typescript
{
  terminals: TerminalState[];
  handleMessage: (msg: ServerMessage) => void;
  setTerminalRef: (sessionId: string, handle: TerminalHandle | null) => void;
}
```

#### `useWebSocket(url, onMessage)`

Handles WebSocket connection with auto-reconnection.

**Returns:**
```typescript
{
  status: string;
  send: (message: ClientMessage) => void;
  connected: boolean;
}
```

#### `useTerminal(name, onData)`

Manages individual terminal lifecycle (xterm.js).

**Returns:**
```typescript
{
  terminalRef: RefObject<HTMLDivElement>;
  write: (data: string) => void;
  clear: () => void;
}
```

#### `useDebugLogger()`

Provides debug logging utilities.

**Returns:**
```typescript
{
  logUI: (level: string, message: any) => void;
}
```

### Components

All components can be imported and used separately:

- `<Header>` - Connection status header
- `<SessionControls>` - Session creation/destruction UI
- `<PromptArea>` - Broadcast input area with special keys
- `<Terminal>` - Individual terminal wrapper
- `<TerminalsContainer>` - Dynamic terminal layout
- `<ButtonRow>` - Reusable button row component

### Utilities

- `parseEscapeSequences(text: string): string` - Parse escape sequences in text
- `specialKeys` - Object containing special key definitions

### Types

All TypeScript types are exported from the module:

- `ClientMessage` - Union of all client → server messages
- `ServerMessage` - Union of all server → client messages
- `TerminalHandle` - Handle for controlling a terminal instance
- Plus all specific message types

## WebSocket Protocol

The module expects a WebSocket server that implements this protocol:

### Client → Server Messages

```typescript
// Create a new session
{
  type: "create_session",
  command: "bash",
  args: ["--login"],        // Optional
  sessionName: "my-bash"    // Optional
}

// Destroy a session
{
  type: "destroy_session",
  sessionId: "session-123"
}

// Send input to session(s)
{
  type: "prompt",
  text: "echo hello",
  target: "session-123"     // Optional: omit to broadcast
}

// List all sessions
{
  type: "list_sessions"
}

// Clear terminal (UI only)
{
  type: "clear"
}
```

### Server → Client Messages

```typescript
// Session created
{
  type: "session_created",
  sessionId: "session-123",
  command: "bash",
  pid: 12345
}

// Session destroyed
{
  type: "session_destroyed",
  sessionId: "session-123",
  reason: "client_requested" | "client_disconnected"
}

// Terminal output
{
  type: "output",
  source: "session-123",
  text: "hello\r\n"
}

// Info/Error messages
{
  type: "info" | "error",
  text: "Message text"
}

// Session list
{
  type: "session_list",
  sessions: [
    { sessionId: "session-123", command: "bash", pid: 12345 }
  ]
}
```

## Styling

The module includes self-contained styles that are scoped to `.terminal-module` class to avoid conflicts.

### Customize Styles

1. **Edit the CSS file:**
   ```
   terminal-module/styles/terminal-module.css
   ```

2. **Override with your own styles:**
   ```css
   /* In your app's CSS */
   .terminal-module {
     /* Your overrides */
   }
   ```

3. **Use className prop:**
   ```tsx
   <TerminalModule
     wsUrl="..."
     className="my-custom-theme"
   />
   ```

### Dark/Light Theme

The module uses a dark theme by default. To create a light theme, override the color variables:

```css
.terminal-module.light-theme {
  background: #fff;
  color: #000;
  /* ... override other colors */
}
```

## Integration Checklist

- [ ] Copy `terminal-module` folder to your project
- [ ] Ensure Tailwind CSS v4 is installed and configured
- [ ] Install peer dependencies (`@xterm/xterm`, `@xterm/addon-fit`)
- [ ] Import and use `<TerminalModule>` component
- [ ] Configure WebSocket URL
- [ ] Ensure your backend implements the WebSocket protocol
- [ ] Test session creation/destruction
- [ ] Test terminal input/output
- [ ] Customize styling (optional)
- [ ] Add callbacks for events (optional)

## Server Requirements

This module requires a WebSocket server that:

1. Accepts WebSocket connections
2. Implements the message protocol (see above)
3. Manages PTY sessions (e.g., using `node-pty`)
4. Handles automatic cleanup on client disconnect

See the `server/` directory in this repository for a reference implementation.

## Troubleshooting

### "Cannot find module" errors

Make sure you've copied the entire `terminal-module` folder and installed dependencies:

```bash
npm install @xterm/xterm @xterm/addon-fit
```

### Styles not loading

Ensure you're importing the CSS:

```tsx
import { TerminalModule } from './terminal-module';
// The CSS is auto-imported from TerminalModule.tsx
```

### WebSocket connection fails

1. Check the WebSocket URL is correct
2. Ensure the server is running
3. Check for CORS issues
4. Verify the server implements the correct protocol

### Terminals not rendering

1. Make sure the parent container has a defined height
2. Check browser console for errors
3. Verify xterm.js dependencies are installed

## License

This module is part of the pty-bun-poc project. Copy and use freely in your projects.

## Support

This is a self-contained module designed for easy integration. If you encounter issues:

1. Check the integration checklist above
2. Review the example in `App.tsx`
3. Verify your WebSocket server implements the protocol
4. Check browser console for errors

## Example Projects

See the main `App.tsx` file in this repository for a complete working example.
