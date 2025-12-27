"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useTaskActions, useUIActions } from "@/hooks/useAppActions";
import { useSelectedTask } from "@/store/selectors";
import { SubtaskList } from "./SubtaskList";
import { TaskHeader } from "./TaskHeader";

export function TaskDetailsPanel() {
  const task = useSelectedTask();
  const { updateTask } = useTaskActions();
  const { selectTask } = useUIActions();
  const [cwd, setCwd] = useState("");

  // Sync cwd with task
  useEffect(() => {
    if (task) {
      setCwd(task.cwd || "");
    }
  }, [task?.id, task?.cwd]);

  if (!task) {
    return (
      <div className="h-full flex items-center justify-center p-8">
        <div className="text-center text-muted-foreground">
          <p>Select a task to view details</p>
        </div>
      </div>
    );
  }

  const handleCwdBlur = () => {
    if (cwd !== (task.cwd || "")) {
      updateTask(task.id, { cwd: cwd.trim() || undefined });
    }
  };

  const handleClose = () => {
    selectTask(null);
  };

  return (
    <div className="h-full">
      <div className="p-6 space-y-6">
        {/* Task header */}
        <TaskHeader task={task} onClose={handleClose} />

        {/* Working Directory */}
        <div className="space-y-2">
          <Label htmlFor="task-cwd">Default Working Directory</Label>
          <Input
            id="task-cwd"
            value={cwd}
            onChange={(e) => setCwd(e.target.value)}
            onBlur={handleCwdBlur}
            placeholder="/path/to/project"
            className="font-mono text-xs"
          />
          <p className="text-[10px] text-muted-foreground">
            Base path for all terminal sessions in this task. Can be overridden
            by subtasks.
          </p>
        </div>

        {/* Subtasks section */}
        <SubtaskList taskId={task.id} />
      </div>
    </div>
  );
}
