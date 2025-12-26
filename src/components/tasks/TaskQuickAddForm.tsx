"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTaskActions } from "@/hooks/useAppActions";
import { useSelectedProjectId } from "@/store/selectors";

interface TaskQuickAddFormProps {
  className?: string;
  placeholder?: string;
}

export function TaskQuickAddForm({
  className,
  placeholder = "Add a new task...",
}: TaskQuickAddFormProps) {
  const [taskTitle, setTaskTitle] = useState("");
  const { addTask } = useTaskActions();
  const selectedProjectId = useSelectedProjectId();

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = taskTitle.trim();

    if (!trimmedTitle || !selectedProjectId) {
      return;
    }

    addTask({
      title: trimmedTitle,
      nodeLabel: "M4",
      priority: "medium",
      taskType: "Feature",
      scope: "",
      projectId: selectedProjectId,
      startedAt: Date.now(),
      difficulty: 1,
    });

    setTaskTitle("");
  };

  return (
    <form onSubmit={handleAddTask} className={className}>
      <Input
        data-testid="quick-add-title"
        value={taskTitle}
        onChange={(e) => setTaskTitle(e.target.value)}
        placeholder={placeholder}
        className="flex-1"
      />
      <Button data-testid="quick-add-submit" type="submit" size="default">
        <Plus className="mr-2 h-4 w-4" />
        Add Task
      </Button>
    </form>
  );
}
