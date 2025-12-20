"use client";

import { useEffect, useState } from "react";
import { ExportImportMenu } from "@/components/ExportImportMenu";
import { SubtaskDetailsPanel } from "@/components/tasks/SubtaskDetailsPanel";
import { TaskDetailsPanel } from "@/components/tasks/TaskDetailsPanel";
import { TaskList } from "@/components/tasks/TaskList";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import {
  useProjectActions,
  useProjects,
  useSelectedProjectId,
  useSelectedSubtaskIdForTask,
  useSelectedTaskId,
} from "@/store/selectors";
import { useTaskStore } from "@/store/useTaskStore";

export default function Home() {
  const [isHydrated, setIsHydrated] = useState(false);
  const selectedProjectId = useSelectedProjectId();
  const selectedTaskId = useSelectedTaskId();
  const selectedSubtaskId = useSelectedSubtaskIdForTask(selectedTaskId ?? "");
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
          <div className="relative flex items-center justify-center">
            <h1 className="text-2xl font-bold">Deadline</h1>
            <div className="absolute right-0">
              <ExportImportMenu />
            </div>
          </div>
        </div>

        {/* Main content - Resizable three-column layout */}
        <div className="flex-1 overflow-hidden">
          <ResizablePanelGroup direction="horizontal">
            {/* Column 1: Task list - always visible */}
            <ResizablePanel
              defaultSize={20}
              minSize={15}
              maxSize={40}
              id="task-list-panel"
            >
              <div className="h-full overflow-y-auto border-r border-border bg-bg-depth-1">
                <TaskList projectId={selectedProjectId} />
              </div>
            </ResizablePanel>

            <ResizableHandle withHandle />

            {/* Column 2: Task details - visible when task selected */}
            {selectedTaskId && (
              <>
                <ResizablePanel
                  defaultSize={selectedSubtaskId ? 40 : 80}
                  minSize={30}
                  maxSize={70}
                  id="task-details-panel"
                >
                  <div className="h-full overflow-y-auto bg-bg-depth-2">
                    <TaskDetailsPanel />
                  </div>
                </ResizablePanel>

                {/* Column 3: Subtask details - visible when subtask selected */}
                {selectedSubtaskId && (
                  <>
                    <ResizableHandle withHandle />
                    <ResizablePanel
                      defaultSize={40}
                      minSize={25}
                      maxSize={60}
                      id="subtask-details-panel"
                    >
                      <div className="h-full overflow-y-auto bg-bg-depth-3">
                        <SubtaskDetailsPanel />
                      </div>
                    </ResizablePanel>
                  </>
                )}
              </>
            )}
          </ResizablePanelGroup>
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
