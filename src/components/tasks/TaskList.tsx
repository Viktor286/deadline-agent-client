'use client';

import { DndContext, closestCenter } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ScrollArea } from '@/components/ui/scroll-area';
import { TaskCard } from './TaskCard';
import { EmptyState } from './EmptyState';
import { useDragAndDrop } from '@/hooks/useDragAndDrop';
import { useTaskNavigation } from '@/hooks/useTaskNavigation';
import { useTasksByProject, useSelectedTaskId, useUIActions } from '@/store/selectors';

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
    <div className="h-full flex flex-col">
      <ScrollArea className="flex-1">
        <div className="p-4 space-y-3" role="list">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
              {tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  isSelected={selectedTaskId === task.id}
                  onSelect={() => selectTask(task.id)}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      </ScrollArea>
    </div>
  );
}
