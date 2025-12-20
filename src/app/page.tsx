"use client";

import { useEffect, useState } from "react";
import { ExportImportMenu } from "@/components/ExportImportMenu";
import { TaskDetailsPanel } from "@/components/tasks/TaskDetailsPanel";
import { TaskList } from "@/components/tasks/TaskList";
import {
  useProjectActions,
  useProjects,
  useSelectedProjectId,
} from "@/store/selectors";
import { useTaskStore } from "@/store/useTaskStore";

export default function Home() {
  const [isHydrated, setIsHydrated] = useState(false);
  const selectedProjectId = useSelectedProjectId();
  const projects = useProjects();

  const { addProject } = useProjectActions();

  // Rehydrate persisted state on mount
  useEffect(() => {
    useTaskStore.persist.rehydrate();
    setIsHydrated(true);
  }, []);

  // Initialize default project if none exists (after hydration)
  useEffect(() => {
    if (isHydrated && projects.length === 0) {
      addProject(
        "Default Project",
        "Your first project",
        "hsl(var(--chart-1))",
      );
    }
  }, [isHydrated, projects.length, addProject]);

  return (
    <div className="min-h-screen bg-background">
      <div className="h-screen flex flex-col">
        {/* Header */}
        <div className="border-b border-border p-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <h1 className="text-2xl font-bold">Deadline</h1>
            <ExportImportMenu />
          </div>
        </div>

        {/* Main content - Split layout */}
        <div className="flex-1 flex flex-row overflow-hidden">
          {/* Left: Task list */}
          <div className="w-1/3 border-r border-border overflow-y-auto">
            <TaskList projectId={selectedProjectId} />
          </div>

          {/* Right: Task details panel */}
          <div className="w-2/3 overflow-y-auto">
            <TaskDetailsPanel />
          </div>
        </div>

        {/* Footer hint */}
        <div className="border-t border-border p-2 bg-muted/30">
          <div className="max-w-7xl mx-auto">
            <p className="text-xs text-muted-foreground text-center">
              Keyboard shortcuts:{" "}
              <kbd className="px-1.5 py-0.5 text-xs bg-background border rounded">
                ↑
              </kbd>
              /
              <kbd className="px-1.5 py-0.5 text-xs bg-background border rounded">
                ↓
              </kbd>{" "}
              or{" "}
              <kbd className="px-1.5 py-0.5 text-xs bg-background border rounded">
                j
              </kbd>
              /
              <kbd className="px-1.5 py-0.5 text-xs bg-background border rounded">
                k
              </kbd>{" "}
              to navigate •{" "}
              <kbd className="px-1.5 py-0.5 text-xs bg-background border rounded">
                Esc
              </kbd>{" "}
              to deselect
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
