'use client';

import { DndContext, closestCenter } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { TaskCard } from './TaskCard';
import { EmptyState } from './EmptyState';
import { useDragAndDrop } from '@/hooks/useDragAndDrop';
import { useTaskNavigation } from '@/hooks/useTaskNavigation';
import {
  useTasksByProject,
  useSelectedTaskId,
  useUIActions,
  useTaskActions,
  useSelectedProjectId
} from '@/store/selectors';
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {Plus} from "lucide-react";
import {useState} from "react";

interface TaskListProps {
  projectId: string | null;
}

export function TaskList({ projectId }: TaskListProps) {
  const [taskTitle, setTaskTitle] = useState('');
  const { addTask } = useTaskActions();
  const selectedProjectId = useSelectedProjectId();
  const tasks = useTasksByProject(projectId);
  const selectedTaskId = useSelectedTaskId();
  const { selectTask } = useUIActions();
  const { sensors, handleDragEnd, taskIds } = useDragAndDrop();

  // Initialize keyboard navigation
  useTaskNavigation();

  if (tasks.length === 0) {
    return <EmptyState />;
  }

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = taskTitle.trim();

    if (!trimmedTitle || !selectedProjectId) {
      return;
    }

    addTask({
      title: trimmedTitle,
      nodeLabel: 'M4',
      priority: 'medium',
      taskType: 'Feature',
      scope: '',
      projectId: selectedProjectId,
      startedAt: Date.now(),
      difficulty: 1,
    });

    setTaskTitle('');
  };

  return (
    <div className="p-4 space-y-3" role="list">
      {/* Quick add task form */}
      <form onSubmit={handleAddTask} className="flex gap-2">
        <Input
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            placeholder="Add a new task..."
            className="flex-1"
        />
        <Button type="submit" size="default">
          <Plus className="mr-2 h-4 w-4" />
          Add Task
        </Button>
      </form>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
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
