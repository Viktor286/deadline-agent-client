"use client";

import { Check, Copy, Trash2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  const { updateSubtask, deleteSubtask } = useSubtaskActions();
  const { selectSubtask } = useUIActions();
  const selectedSubtaskId = useSelectedSubtaskIdForTask(subtask.taskId);
  const isSelected = selectedSubtaskId === subtask.id;

  const isDone = subtask.status === "done";

  const handleToggleStatus = () => {
    updateSubtask(subtask.id, {
      status: isDone ? "planned" : "done",
    });
  };

  const handleDelete = () => {
    if (confirm("Delete this subtask?")) {
      deleteSubtask(subtask.id);
    }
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
    <Card>
      <CardContent className="px-3">
        {/* Main row */}
        <div className="flex items-stretch gap-3">
          {/* Checkbox */}
          <div className="flex items-center justify-center px-1">
            <Checkbox
              checked={isDone}
              onCheckedChange={handleToggleStatus}
              className="h-6 w-6 data-[state=checked]:bg-done data-[state=checked]:border-done dark:data-[state=checked]:bg-done dark:data-[state=checked]:border-done"
            />
          </div>

          {/* Content */}
          <div
            className={cn(
              "flex-1 min-w-0 cursor-pointer rounded p-2 transition-colors hover:bg-accent/50",
              isSelected && "bg-accent",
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
              <div className="flex items-center gap-2">
                <h3
                  className={cn(
                    "font-medium text-lg flex-1",
                    isDone && "line-through text-muted-foreground",
                  )}
                >
                  {subtask.title}
                </h3>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCopyTitle();
                  }}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Copy title"
                >
                  {isCopied ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Delete button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={handleDelete}
            className="h-8 w-8 text-destructive hover:text-destructive/90 self-start mt-1"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
