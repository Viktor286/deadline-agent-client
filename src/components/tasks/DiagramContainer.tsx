"use client";

import dynamic from "next/dynamic";
import {
  PRIMARY_SERVER_CONFIG,
  SECONDARY_SERVER_CONFIG,
} from "@/config/server";
import { cn } from "@/lib/utils";

// Dynamic import to avoid SSR issues with xterm.js
const TerminalModule = dynamic(
  () => import("@/modules/terminal-module").then((mod) => mod.TerminalModule),
  { ssr: false },
);

interface DiagramContainerProps {
  subtaskId: string;
  children?: React.ReactNode;
  className?: string;
  showExtendedSessionControls?: boolean;
}

export function DiagramContainer({
  subtaskId,
  children: _children,
  className,
  showExtendedSessionControls = true,
}: DiagramContainerProps) {
  return (
    <div className={cn("flex flex-col gap-2 w-full", className)}>
      <TerminalModule
        showExtendedSessionControls={showExtendedSessionControls}
        servers={[PRIMARY_SERVER_CONFIG, SECONDARY_SERVER_CONFIG]}
        subtaskId={subtaskId}
        onConnectionStatusChange={(status) => {
          console.log("Terminal connection status:", status);
        }}
        onSessionCreated={(sessionId, command, pid) => {
          console.log("Session created:", {
            sessionId,
            command,
            pid,
          });
        }}
        onSessionDestroyed={(sessionId, reason) => {
          console.log("Session destroyed:", { sessionId, reason });
        }}
      />
    </div>
  );
}
