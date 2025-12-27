import { type FormEvent, useCallback, useRef, useState } from "react";
import {
  SESSION_PRESETS,
  type SessionPreset,
  THEME_OPTIONS,
} from "../../constants/sessionPresets";
import { useTerminalStore } from "../../store/useTerminalStore";
import type { ServerConfig, TerminalTheme } from "../../types/messages";
import { SessionControlsView } from "../presentational/SessionControlsView";
import { ServerStatusContainer } from "./ServerStatusContainer";

interface SessionControlsContainerProps {
  subtaskId: string;
  servers: ServerConfig[];
  onCreateSession: (
    command: string,
    args?: string[],
    sessionName?: string,
    cwd?: string,
    theme?: TerminalTheme,
    serverId?: string,
  ) => void;
  onDestroySession: (sessionId: string) => void;
}

/**
 * Container component for session controls
 * Handles business logic and connects to Zustand store
 */
export function SessionControlsContainer({
  subtaskId,
  servers,
  onCreateSession,
  onDestroySession,
}: SessionControlsContainerProps) {
  // Local UI state
  const [command, setCommand] = useState("opencode");
  const [args, setArgs] = useState("");
  const [sessionName, setSessionName] = useState("");
  const [selectedServerId, setSelectedServerId] = useState<string>("");
  const [selectedTheme, setSelectedTheme] = useState<string>("default");

  // Cache for terminals to prevent infinite loops
  const previousTerminalsRef = useRef<
    Array<{ sessionId: string; command: string; pid: number }>
  >([]);

  // Get terminals for this subtask from store with caching
  const terminals = useTerminalStore((state) => {
    const newTerminals = state.getTerminalsForSubtask(subtaskId).map((t) => ({
      sessionId: t.sessionId,
      command: t.command,
      pid: t.pid,
    }));

    // Compare with previous to avoid unnecessary re-renders
    const prev = previousTerminalsRef.current;
    if (
      newTerminals.length === prev.length &&
      newTerminals.every((nt, i) => {
        const pt = prev[i];
        return (
          pt &&
          nt.sessionId === pt.sessionId &&
          nt.command === pt.command &&
          nt.pid === pt.pid
        );
      })
    ) {
      return prev;
    }

    previousTerminalsRef.current = newTerminals;
    return newTerminals;
  });

  // Get default server ID from store
  const defaultServerId = useTerminalStore((state) => state.defaultServerId);

  // Handle manual form submission
  const handleSubmit = useCallback(
    (e: FormEvent) => {
      e.preventDefault();

      if (!command.trim()) {
        alert("Command is required");
        return;
      }

      const parsedArgs = args.trim()
        ? args.split(" ").filter(Boolean)
        : undefined;
      const finalSessionName = sessionName.trim() || undefined;
      const targetServerId = selectedServerId || defaultServerId || undefined;

      onCreateSession(
        command.trim(),
        parsedArgs,
        finalSessionName,
        undefined, // cwd
        undefined, // theme
        targetServerId,
      );

      // Reset form
      setCommand("");
      setArgs("");
      setSessionName("");
    },
    [
      command,
      args,
      sessionName,
      selectedServerId,
      defaultServerId,
      onCreateSession,
    ],
  );

  // Handle preset click
  const handlePresetClick = useCallback(
    (preset: SessionPreset) => {
      // Use theme override if selected, otherwise use preset's default theme
      const finalTheme =
        selectedTheme === "default"
          ? preset.theme
          : THEME_OPTIONS[selectedTheme];

      // Determine target server (UI dropdown overrides preset):
      // 1. UI selected server (highest priority - overrides preset)
      // 2. Preset's serverUrl
      // 3. Default server
      let targetServerId: string | undefined;

      if (selectedServerId) {
        // UI dropdown selection overrides preset
        targetServerId = selectedServerId;
      } else if (preset.serverUrl) {
        // Use preset's server if no UI selection
        const matchingServer = servers.find((s) => s.url === preset.serverUrl);
        targetServerId = matchingServer?.id;
      } else {
        // Fall back to default server
        targetServerId = defaultServerId || undefined;
      }

      onCreateSession(
        preset.command,
        preset.args,
        preset.sessionName,
        preset.cwd,
        finalTheme,
        targetServerId,
      );
    },
    [
      selectedTheme,
      selectedServerId,
      defaultServerId,
      servers,
      onCreateSession,
    ],
  );

  return (
    <>
      {/* Server Status Indicators */}
      <ServerStatusContainer />

      <SessionControlsView
        servers={servers}
        terminals={terminals}
        presets={SESSION_PRESETS}
        themeOptions={THEME_OPTIONS}
        command={command}
        args={args}
        sessionName={sessionName}
        selectedServerId={selectedServerId}
        selectedTheme={selectedTheme}
        onCommandChange={setCommand}
        onArgsChange={setArgs}
        onSessionNameChange={setSessionName}
        onServerChange={setSelectedServerId}
        onThemeChange={setSelectedTheme}
        onSubmit={handleSubmit}
        onPresetClick={handlePresetClick}
        onDestroySession={onDestroySession}
      />
    </>
  );
}
