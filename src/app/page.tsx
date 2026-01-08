"use client";

import { useEffect, useState } from "react";
import { ExportImportMenu } from "@/components/ExportImportMenu";
import { StatusBar } from "@/components/StatusBar";
import { SubtaskDetailsPanel } from "@/components/tasks/SubtaskDetailsPanel";
import { TaskDetailsPanel } from "@/components/tasks/TaskDetailsPanel";
import { TaskList } from "@/components/tasks/TaskList";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { useProjectActions } from "@/hooks/useAppActions";
import {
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
  const _selectedSubtaskId = useSelectedSubtaskIdForTask(selectedTaskId ?? "");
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
            <h1 className="text-2xl">
              <span className="text-3xl font-bold">⊘</span> Deadline Agent
            </h1>
            <div className="absolute right-0">
              <ExportImportMenu />
            </div>
          </div>
        </div>

        {/* Main content - Resizable three-column layout */}
        <div className="flex-1 overflow-hidden pb-8">
          <ResizablePanelGroup direction="horizontal">
            {/* Column 1: Task list */}
            <ResizablePanel
              defaultSize={23}
              minSize={10}
              maxSize={30}
              id="task-list-panel"
            >
              <div className="h-full overflow-y-auto border-r border-border bg-bg-depth-1">
                <TaskList projectId={selectedProjectId} />
              </div>
            </ResizablePanel>

            <ResizableHandle withHandle />

            {/* Column 2: Task details */}
            <ResizablePanel
              defaultSize={25}
              minSize={15}
              maxSize={40}
              id="task-details-panel"
            >
              <div className="h-full overflow-y-auto bg-bg-depth-2">
                <TaskDetailsPanel />
              </div>
            </ResizablePanel>

            <ResizableHandle withHandle />

            {/* Column 3: Subtask details */}
            <ResizablePanel
              defaultSize={52}
              minSize={30}
              maxSize={80}
              id="subtask-details-panel"
            >
              <div className="h-full overflow-y-auto bg-bg-depth-3">
                <SubtaskDetailsPanel />
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>

        {/* IDE-style status bar */}
        <StatusBar />
      </div>
    </div>
  );
}
