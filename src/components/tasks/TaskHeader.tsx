"use client";

import { Calendar, Target, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useTaskActions } from "@/hooks/useAppActions";
import { PRIORITY_COLORS } from "@/lib/constants";
import { formatDate } from "@/lib/taskUtils";
import type { Task } from "@/store/types";

interface TaskHeaderProps {
  task: Task;
  onClose: () => void;
}

export function TaskHeader({ task, onClose }: TaskHeaderProps) {
  const { deleteTask } = useTaskActions();

  const handleDelete = () => {
    if (confirm(`Delete task "${task.title}"?`)) {
      deleteTask(task.id);
      onClose();
    }
  };

  return (
    <div className="space-y-4">
      {/* Header row */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <code className="text-xs text-muted-foreground font-mono">
            {task.taskCode}
          </code>
          <h2
            data-testid="task-details-title"
            className="text-2xl font-bold mt-1 leading-tight"
          >
            {task.title}
          </h2>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleDelete}
          className="text-destructive hover:text-destructive/90"
        >
          <Trash2 className="h-5 w-5" />
        </Button>
      </div>

      {/* Badges */}
      <div className="flex items-center gap-2 flex-wrap">
        <Badge variant={PRIORITY_COLORS[task.priority]}>
          {task.priority} priority
        </Badge>
        <Badge variant="outline">{task.taskType}</Badge>
        <Badge variant="secondary">{task.nodeLabel}</Badge>
      </div>

      {/* Metadata */}
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span>Started {formatDate(task.startedAt)}</span>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground">
          <Target className="h-4 w-4" />
          <span>{task.difficulty} story points</span>
        </div>
      </div>

      <Separator />
    </div>
  );
}
