"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Check, Copy, GripVertical } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useSubtaskActions, useUIActions } from "@/hooks/useAppActions";
import { SUBTASK_STATUS_COLORS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useSelectedSubtaskIdForTask } from "@/store/selectors";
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

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: subtask.id,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition: isDragging ? "none" : transition,
  };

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
      ref={setNodeRef}
      style={style}
      data-testid="subtask-item"
      aria-selected={isSelected}
      className={cn(
        "py-2 transition-all hover:shadow-sm will-change-transform",
        isSelected && "ring-2 ring-primary bg-background",
        isDragging && "opacity-50 z-50",
      )}
    >
      <CardContent className="px-4">
        {/* Main row */}
        <div className="flex items-center gap-3">
          {/* Drag handle */}
          <button
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground"
            aria-label="Drag to reorder subtask"
            onClick={(e) => e.stopPropagation()}
          >
            <GripVertical className="h-4 w-4" />
          </button>

          {/* Checkbox */}
          <div className="flex items-center justify-center">
            <Checkbox
              checked={isDone}
              onCheckedChange={handleToggleStatus}
              className="h-6 w-6 data-[state=checked]:bg-done-check data-[state=checked]:border-done-check dark:data-[state=checked]:bg-done-check dark:data-[state=checked]:border-done-check"
            />
          </div>

          {/* Content */}
          <button
            type="button"
            className={cn(
              "flex-1 min-w-0 cursor-pointer px-2 py-2 rounded-md transition-colors hover:bg-accent/50 text-left",
            )}
            onClick={() => selectSubtask(subtask.taskId, subtask.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                selectSubtask(subtask.taskId, subtask.id);
              }
            }}
          >
            <div className="space-y-1">
              <Badge
                size="sm"
                variant={
                  subtask.status === "in_progress" ||
                  subtask.status === "done" ||
                  subtask.status === "planned" ||
                  subtask.status === "on_hold"
                    ? "outline"
                    : SUBTASK_STATUS_COLORS[subtask.status]
                }
                className={cn(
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
                data-testid="subtask-title"
                className={cn(
                  "font-medium text-lg",
                  isDone && "line-through text-done-dark",
                )}
              >
                {subtask.title}
              </h3>
            </div>
          </button>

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
