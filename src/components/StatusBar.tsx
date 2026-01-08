"use client";

import { ServerStatusContainer } from "@/modules/terminal-module/components/containers/ServerStatusContainer";

/**
 * IDE-style sticky footer status bar
 * Shows global application status like server connections
 */
export function StatusBar() {
  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 h-8 bg-background border-t-2 border-border/50 flex items-center justify-end px-3 gap-4 text-sm font-mono shadow-lg">
      <ServerStatusContainer />
    </div>
  );
}
