import type { TerminalStore } from "@/modules/terminal-module/store/useTerminalStore";

declare global {
  interface Window {
    __terminalStore?: {
      getState: () => TerminalStore;
    };
  }
}
