"use client";

import { Maximize2, Minimize2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  SECONDARY_SERVER_CONFIG,
  TERMINAL_SERVER_CONFIG,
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
  initialHeight?: number;
}

export function DiagramContainer({
  subtaskId,
  children: _children,
  className,
  initialHeight = 1200,
}: DiagramContainerProps) {
  const [height, setHeight] = useState(initialHeight);
  const [isExpanded, setIsExpanded] = useState(false);

  // Toggle between initial height and 1000px
  const toggleExpand = () => {
    setIsExpanded(!isExpanded);
    setHeight(isExpanded ? initialHeight : 1000);
  };

  return (
    <div className={cn("flex flex-col gap-2 w-full", className)}>
      <div className="flex items-center justify-between px-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={toggleExpand}
          title={isExpanded ? "Collapse" : "Expand to 1000px"}
        >
          {isExpanded ? (
            <Minimize2 className="h-3 w-3" />
          ) : (
            <Maximize2 className="h-3 w-3" />
          )}
        </Button>
      </div>

      <div
        className="relative border rounded-lg overflow-hidden bg-blue-900/10 border-blue-500/20"
        style={{ height: `${height}px` }}
      >
        <div className="absolute inset-0 overflow-auto custom-scrollbar">
          <div className="min-w-[600px] min-h-[1000px] p-8 flex items-center justify-center bg-blue-950/20">
            {/* Interactive container */}

            <TerminalModule
              servers={[
                {
                  id: TERMINAL_SERVER_CONFIG.id,
                  name: TERMINAL_SERVER_CONFIG.name,
                  url: TERMINAL_SERVER_CONFIG.url,
                  isDefault: TERMINAL_SERVER_CONFIG.isDefault,
                  color: TERMINAL_SERVER_CONFIG.color,
                },
                {
                  id: SECONDARY_SERVER_CONFIG.id,
                  name: SECONDARY_SERVER_CONFIG.name,
                  url: SECONDARY_SERVER_CONFIG.url,
                  color: SECONDARY_SERVER_CONFIG.color,
                },
              ]}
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
        </div>
      </div>
    </div>
  );
}
