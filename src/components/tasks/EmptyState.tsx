import { FileQuestion } from "lucide-react";
import { TaskQuickAddForm } from "./TaskQuickAddForm";

interface EmptyStateProps {
  title?: string;
  description?: string;
}

export function EmptyState({
  title = "No tasks yet",
  description = "Create your first task to get started",
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <div className="rounded-full bg-muted p-4 mb-4">
        <FileQuestion className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold mb-2 text-center">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-sm mb-6 text-center">
        {description}
      </p>

      {/* Quick add task form */}
      <div className="w-full max-w-md">
        <TaskQuickAddForm className="flex gap-2" />
      </div>
    </div>
  );
}
