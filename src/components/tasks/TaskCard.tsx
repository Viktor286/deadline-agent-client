"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { PRIORITY_COLORS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { useTaskProgress, useTaskSubtaskCount } from "@/store/selectors";
import type { Task } from "@/store/types";

interface TaskCardProps {
  task: Task;
  isSelected: boolean;
  onSelect: () => void;
  onClose?: () => void;
}

export function TaskCard({
  task,
  isSelected,
  onSelect,
  onClose,
}: TaskCardProps) {
  const progress = useTaskProgress(task.id);
  const subtaskCount = useTaskSubtaskCount(task.id);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <Card
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      data-task-id={task.id}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        "cursor-pointer transition-all hover:shadow-md",
        isSelected && "ring-2 ring-primary",
        isDragging && "opacity-50",
      )}
      aria-selected={isSelected}
    >
      <CardContent className="flex items-start gap-3 py-4 px-4 relative">
        {/* Drag handle */}
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground mt-0.5"
          aria-label="Drag to reorder task"
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="h-5 w-5" />
        </button>

        {/* Task content */}
        <div className="flex-1 min-w-0 space-y-3">
          {/* Header: Task code + Badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <code className="text-xs text-muted-foreground font-mono">
              {task.taskCode}
            </code>
            <Badge variant={PRIORITY_COLORS[task.priority] as any}>
              {task.priority}
            </Badge>
            <Badge variant="outline" className="text-xs">
              {task.taskType}
            </Badge>
            <Badge variant="secondary" className="text-xs">
              {task.nodeLabel}
            </Badge>
          </div>

          {/* Title */}
          <h3 className="font-semibold text-base leading-tight line-clamp-2">
            {task.title}
          </h3>

          {/* Progress bar + Subtask count */}
          {subtaskCount > 0 && (
            <div className="flex items-center gap-3">
              <Progress value={progress} className="h-1.5 flex-1" />
              <span className="text-xs text-muted-foreground whitespace-nowrap">
                {subtaskCount} subtask{subtaskCount !== 1 ? "s" : ""}
              </span>
            </div>
          )}

          {/* Footer: Difficulty */}
          {task.difficulty > 0 && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Story points: {task.difficulty}</span>
            </div>
          )}
        </div>

        {/* Close button - only shown when selected */}
        {isSelected && onClose && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-2 right-2 h-7 w-7"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label="Close task details"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
