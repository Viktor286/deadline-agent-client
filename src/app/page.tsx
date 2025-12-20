'use client';

import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { TaskList } from '@/components/tasks/TaskList';
import { TaskDetailsPanel } from '@/components/tasks/TaskDetailsPanel';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTaskStore } from '@/store/useTaskStore';
import { useSelectedProjectId, useProjects, useTaskActions, useProjectActions } from '@/store/selectors';

export default function Home() {
  const [taskTitle, setTaskTitle] = useState('');
  const [isHydrated, setIsHydrated] = useState(false);
  const selectedProjectId = useSelectedProjectId();
  const projects = useProjects();
  const { addTask } = useTaskActions();
  const { addProject } = useProjectActions();

  // Rehydrate persisted state on mount
  useEffect(() => {
    useTaskStore.persist.rehydrate();
    setIsHydrated(true);
  }, []);

  // Initialize default project if none exists (after hydration)
  useEffect(() => {
    if (isHydrated && projects.length === 0) {
      addProject('Default Project', 'Your first project', 'hsl(var(--chart-1))');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrated, projects.length]);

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
    <div className="min-h-screen bg-background">
      <div className="h-screen flex flex-col">
        {/* Header */}
        <div className="border-b border-border p-4">
          <div className="max-w-7xl mx-auto">
            <h1 className="text-2xl font-bold mb-4">Task Management</h1>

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
          </div>
        </div>

        {/* Main content - Split layout */}
        <div className="flex-1 grid grid-cols-[1fr,600px] gap-0 overflow-hidden">
          {/* Left: Task list */}
          <div className="h-full border-r border-border overflow-y-auto">
            <TaskList projectId={selectedProjectId} />
          </div>

          {/* Right: Task details panel */}
          <div className="h-full overflow-y-auto">
            <TaskDetailsPanel />
          </div>
        </div>

        {/* Footer hint */}
        <div className="border-t border-border p-2 bg-muted/30">
          <div className="max-w-7xl mx-auto">
            <p className="text-xs text-muted-foreground text-center">
              Keyboard shortcuts: <kbd className="px-1.5 py-0.5 text-xs bg-background border rounded">↑</kbd>/
              <kbd className="px-1.5 py-0.5 text-xs bg-background border rounded">↓</kbd> or{' '}
              <kbd className="px-1.5 py-0.5 text-xs bg-background border rounded">j</kbd>/
              <kbd className="px-1.5 py-0.5 text-xs bg-background border rounded">k</kbd> to navigate •{' '}
              <kbd className="px-1.5 py-0.5 text-xs bg-background border rounded">Esc</kbd> to deselect
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
