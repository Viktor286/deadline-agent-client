"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { SUBTASK_STATUS_COLORS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import {
  useSelectedSubtaskIdForTask,
  useSubtaskActions,
  useUIActions,
} from "@/store/selectors";
import type { Subtask } from "@/store/types";

interface SubtaskItemProps {
  subtask: Subtask;
}

export function SubtaskItem({ subtask }: SubtaskItemProps) {
  const [isCopied, setIsCopied] = useState(false);
  const { updateSubtask } = useSubtaskActions();
  const { selectSubtask } = useUIActions();
  const selectedSubtaskId = useSelectedSubtaskIdForTask(subtask.taskId);
  const isSelected = selectedSubtaskId === subtask.id;

  const isDone = subtask.status === "done";

  const handleToggleStatus = () => {
    updateSubtask(subtask.id, {
      status: isDone ? "planned" : "done",
    });
  };

  const handleCopyTitle = async () => {
    try {
      await navigator.clipboard.writeText(subtask.title);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  };

  return (
    <Card
      className={cn(
        "py-2 transition-all hover:shadow-sm",
        isSelected && "ring-2 ring-primary",
      )}
    >
      <CardContent className="px-4">
        {/* Main row */}
        <div className="flex items-center gap-3">
          {/* Checkbox */}
          <div className="flex items-center justify-center">
            <Checkbox
              checked={isDone}
              onCheckedChange={handleToggleStatus}
              className="h-6 w-6 data-[state=checked]:bg-done-check data-[state=checked]:border-done-check dark:data-[state=checked]:bg-done-check dark:data-[state=checked]:border-done-check"
            />
          </div>

          {/* Content */}
          <div
            className={cn(
              "flex-1 min-w-0 cursor-pointer px-4 py-4 rounded-md transition-colors hover:bg-accent/50",
              isSelected && "bg-accent/30",
            )}
            onClick={() => selectSubtask(subtask.taskId, subtask.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                selectSubtask(subtask.taskId, subtask.id);
              }
            }}
            role="button"
            tabIndex={0}
          >
            <div className="space-y-1">
              <Badge
                variant={
                  subtask.status === "in_progress" ||
                  subtask.status === "done" ||
                  subtask.status === "planned" ||
                  subtask.status === "on_hold"
                    ? "outline"
                    : SUBTASK_STATUS_COLORS[subtask.status]
                }
                className={cn(
                  "text-xs",
                  subtask.status === "planned" &&
                    "bg-planned/20 text-planned border-planned/30",
                  subtask.status === "in_progress" &&
                    "bg-progress/10 text-progress border-progress/20",
                  subtask.status === "done" &&
                    "bg-done/10 text-done border-done/20",
                  subtask.status === "on_hold" &&
                    "bg-on-hold/10 text-on-hold border-on-hold/20",
                )}
              >
                {subtask.status.replace("_", " ")}
              </Badge>
              <h3
                className={cn(
                  "font-medium text-lg",
                  isDone && "line-through text-done-dark",
                )}
              >
                {subtask.title}
              </h3>
            </div>
          </div>

          {/* Copy button - centered vertically */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleCopyTitle();
            }}
            className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors cursor-pointer"
            aria-label="Copy title"
          >
            {isCopied ? (
              <Check className="h-6 w-6 text-green-500" />
            ) : (
              <Copy className="h-6 w-6" />
            )}
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
