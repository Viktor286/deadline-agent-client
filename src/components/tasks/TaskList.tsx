"use client";

import { closestCenter, DndContext } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useDragAndDrop } from "@/hooks/useDragAndDrop";
import { useTaskNavigation } from "@/hooks/useTaskNavigation";
import {
  useSelectedTaskId,
  useTasksByProject,
  useUIActions,
} from "@/store/selectors";
import { EmptyState } from "./EmptyState";
import { TaskCard } from "./TaskCard";
import { TaskQuickAddForm } from "./TaskQuickAddForm";

interface TaskListProps {
  projectId: string | null;
}

export function TaskList({ projectId }: TaskListProps) {
  const tasks = useTasksByProject(projectId);
  const selectedTaskId = useSelectedTaskId();
  const { selectTask } = useUIActions();
  const { sensors, handleDragEnd, taskIds } = useDragAndDrop();

  // Initialize keyboard navigation
  useTaskNavigation();

  if (tasks.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="p-4 space-y-3">
      {/* Quick add task form */}
      <TaskQuickAddForm className="flex gap-2" />
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              isSelected={selectedTaskId === task.id}
              onSelect={() => selectTask(task.id)}
              onClose={() => selectTask(null)}
            />
          ))}
        </SortableContext>
      </DndContext>
    </div>
  );
}
