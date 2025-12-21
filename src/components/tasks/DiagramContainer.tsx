"use client";

import { Maximize2, Minimize2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import dynamic from "next/dynamic";

// Dynamic import to avoid SSR issues with xterm.js
const TerminalModule = dynamic(
  () => import("@/modules/terminal-module").then((mod) => mod.TerminalModule),
  { ssr: false }
);

interface DiagramContainerProps {
  children?: React.ReactNode;
  className?: string;
  initialHeight?: number;
}

export function DiagramContainer({
  children,
  className,
  initialHeight = 300,
}: DiagramContainerProps) {
  const [height, setHeight] = useState(initialHeight);
  const [isExpanded, setIsExpanded] = useState(false);

  // Toggle between initial height and 1000px
  const toggleExpand = () => {
    setIsExpanded(!isExpanded);
    setHeight(isExpanded ? initialHeight : 800);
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
      {/* Height Adjuster (Simple Slider) */}
      <div className="flex items-center gap-2 px-1">
        <input
          type="range"
          min="200"
          max="2000"
          value={height}
          onChange={(e) => setHeight(Number(e.target.value))}
          className="flex-1 h-1.5 bg-blue-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
        />
        <span className="text-[10px] font-mono text-muted-foreground w-12 text-right">
          {height}px
        </span>
      </div>

      <div
        className="relative border rounded-lg overflow-hidden bg-blue-900/10 border-blue-500/20"
        style={{ height: `${height}px` }}
      >
        <div className="absolute inset-0 overflow-auto custom-scrollbar">
          <div className="min-w-[600px] min-h-[1000px] p-8 flex items-center justify-center bg-blue-950/20">
            {/* Interactive container */}
            <TerminalModule
              wsUrl="ws://localhost:3001/ws"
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
            {children || (
              <div className="text-blue-400/50 italic text-sm w-[600px] h-[1000px] border-2 border-amber-600"></div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
