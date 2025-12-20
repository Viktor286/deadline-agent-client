'use client';

import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { TaskHeader } from './TaskHeader';
import { SubtaskList } from './SubtaskList';
import { useSelectedTask, useTaskActions, useUIActions } from '@/store/selectors';
import { useState, useEffect } from 'react';

export function TaskDetailsPanel() {
  const task = useSelectedTask();
  const { updateTask } = useTaskActions();
  const { selectTask } = useUIActions();
  const [scope, setScope] = useState('');

  // Sync scope with task
  useEffect(() => {
    if (task) {
      setScope(task.scope);
    }
  }, [task]);

  if (!task) {
    return (
      <div className="h-full flex items-center justify-center p-8">
        <div className="text-center text-muted-foreground">
          <p>Select a task to view details</p>
        </div>
      </div>
    );
  }

  const handleScopeBlur = () => {
    if (scope !== task.scope) {
      updateTask(task.id, { scope });
    }
  };

  const handleClose = () => {
    selectTask(null);
  };

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header with close button */}
      <div className="border-b border-border p-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Task Details</h2>
        <Button variant="ghost" size="icon" onClick={handleClose}>
          <X className="h-5 w-5" />
        </Button>
      </div>

      {/* Scrollable content */}
      <ScrollArea className="flex-1">
        <div className="p-6 space-y-6">
          {/* Task header */}
          <TaskHeader task={task} onClose={handleClose} />

          {/* Scope section */}
          <div className="space-y-2">
            <Label htmlFor="task-scope">Scope</Label>
            <Textarea
              id="task-scope"
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              onBlur={handleScopeBlur}
              placeholder="Describe the scope of this task..."
              className="min-h-[100px] resize-none"
            />
          </div>

          <Separator />

          {/* Subtasks section */}
          <SubtaskList taskId={task.id} />
        </div>
      </ScrollArea>
    </div>
  );
}
