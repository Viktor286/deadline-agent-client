import { useCallback, useMemo } from "react";

export type DebugMode = "off" | "rendered" | "all";

export function useDebugLogger() {
  const DEBUG_PARAM = new URLSearchParams(location.search).get("debug");
  const DEBUG_MODE: DebugMode =
    DEBUG_PARAM === "0" ? "off" : DEBUG_PARAM === "all" ? "all" : "rendered";
  const SHOW_LOG_TIMESTAMP = DEBUG_MODE === "all";

  const logUI = useCallback(
    (event: string, data?: any) => {
      if (DEBUG_MODE === "off") return;
      if (DEBUG_MODE === "rendered" && !event.endsWith(".rendered")) return;
      const prefix = SHOW_LOG_TIMESTAMP
        ? "[UI " + new Date().toISOString() + "] "
        : "[UI] ";
      if (data !== undefined) console.log(prefix + event, data);
      else console.log(prefix + event);
    },
    [DEBUG_MODE, SHOW_LOG_TIMESTAMP],
  );

  return useMemo(() => ({ logUI, DEBUG_MODE }), [logUI, DEBUG_MODE]);
}
