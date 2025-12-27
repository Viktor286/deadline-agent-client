import {
  type FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useSubtask, useTask } from "@/store/selectors";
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
  // Get context
  const subtask = useSubtask(subtaskId);
  const task = useTask(subtask?.taskId ?? null);

  // Calculate effective CWD
  // Order: Subtask CWD > Task CWD > undefined
  const effectiveCwd = subtask?.cwd || task?.cwd || "";

  // Local UI state
  const [command, setCommand] = useState("opencode");
  const [args, setArgs] = useState("");
  const [sessionName, setSessionName] = useState("");
  const [cwd, setCwd] = useState(effectiveCwd);
  const [selectedServerId, setSelectedServerId] = useState<string>("");
  const [selectedTheme, setSelectedTheme] = useState<string>("default");

  // Sync CWD when effective CWD changes (e.g. switching subtasks)
  // Only update if the user hasn't typed a custom value (or we could just overwrite?)
  // For now, let's overwrite to ensure context switching updates the default.
  useEffect(() => {
    setCwd(effectiveCwd);
  }, [effectiveCwd]);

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
      const finalCwd = cwd.trim() || undefined;
      const targetServerId = selectedServerId || defaultServerId || undefined;

      onCreateSession(
        command.trim(),
        parsedArgs,
        finalSessionName,
        finalCwd,
        undefined, // theme
        targetServerId,
      );

      // Reset form (keep CWD as is or reset to effective? Keep as is for repeated commands)
      setCommand("");
      setArgs("");
      setSessionName("");
    },
    [
      command,
      args,
      sessionName,
      cwd,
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

      // Determine CWD:
      // 1. UI Input (if changed from effective default? - tricky. Let's say if UI input is non-empty and different from effective default, use it?
      //    Or just prioritize Preset CWD if available, then UI input?)
      //    Wait, the user wants "UI driven path field... Pre populate... override".
      //    If the user types in the box, that should probably take precedence for "Manual" creation.
      //    For "Preset" clicks, usually presets have their own fixed CWD.
      //    But maybe we want to allow overriding preset CWDs too?
      //    Let's assume: Preset CWD > UI Input CWD (if manually set) > Effective CWD.
      //    Actually, if I click a preset, I might want it to run in my Task's CWD if the preset doesn't enforce one.

      const targetCwd = cwd.trim() || preset.cwd || undefined;

      onCreateSession(
        preset.command,
        preset.args,
        preset.sessionName,
        targetCwd,
        finalTheme,
        targetServerId,
      );
    },
    [
      selectedTheme,
      selectedServerId,
      defaultServerId,
      cwd,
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
        cwd={cwd}
        selectedServerId={selectedServerId}
        selectedTheme={selectedTheme}
        onCommandChange={setCommand}
        onArgsChange={setArgs}
        onSessionNameChange={setSessionName}
        onCwdChange={setCwd}
        onServerChange={setSelectedServerId}
        onThemeChange={setSelectedTheme}
        onSubmit={handleSubmit}
        onPresetClick={handlePresetClick}
        onDestroySession={onDestroySession}
      />
    </>
  );
}
