"use client";

import { useEffect, useRef, useState } from "react";
import { ExportImportMenu } from "@/components/ExportImportMenu";
import { StatusBar } from "@/components/StatusBar";
import { SubtaskDetailsPanel } from "@/components/tasks/SubtaskDetailsPanel";
import { TaskDetailsPanel } from "@/components/tasks/TaskDetailsPanel";
import { TaskList } from "@/components/tasks/TaskList";
import { Button } from "@/components/ui/button";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useProjectActions } from "@/hooks/useAppActions";
import {
  useProjects,
  useSelectedProjectId,
  useSelectedSubtaskIdForTask,
  useSelectedTaskId,
} from "@/store/selectors";
import { useTaskStore } from "@/store/useTaskStore";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import type { ImperativePanelHandle } from "react-resizable-panels";

export default function Home() {
  const [isHydrated, setIsHydrated] = useState(false);
  const selectedProjectId = useSelectedProjectId();
  const selectedTaskId = useSelectedTaskId();
  const _selectedSubtaskId = useSelectedSubtaskIdForTask(selectedTaskId ?? "");
  const projects = useProjects();
  const taskListPanelRef = useRef<ImperativePanelHandle>(null);
  const [isTaskPanelCollapsed, setIsTaskPanelCollapsed] = useState(false);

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

        {/* Main content - Resizable three-column layout + Left Shelf */}
        <div className="flex-1 overflow-hidden flex flex-row pb-8">
          {/* Left Shelf */}
          <div className="w-12 border-r border-border bg-bg-depth-1 flex flex-col items-center py-4 gap-2 z-10">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      const panel = taskListPanelRef.current;
                      if (panel) {
                        if (isTaskPanelCollapsed) {
                          panel.resize(23);
                        } else {
                          panel.collapse();
                        }
                      }
                    }}
                  >
                    {isTaskPanelCollapsed ? (
                      <PanelLeftOpen className="h-5 w-5" />
                    ) : (
                      <PanelLeftClose className="h-5 w-5" />
                    )}
                    <span className="sr-only">
                      {isTaskPanelCollapsed
                        ? "Show Task List"
                        : "Hide Task List"}
                    </span>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  <p>
                    {isTaskPanelCollapsed
                      ? "Show Task List"
                      : "Hide Task List"}
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>

          <div className="flex-1 min-w-0">
            <ResizablePanelGroup direction="horizontal">
              {/* Column 1: Task list */}
              <ResizablePanel
                ref={taskListPanelRef}
                defaultSize={23}
                minSize={10}
                maxSize={30}
                id="task-list-panel"
                collapsible={true}
                collapsedSize={0}
                onCollapse={() => setIsTaskPanelCollapsed(true)}
                onExpand={() => setIsTaskPanelCollapsed(false)}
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
        </div>

        {/* IDE-style status bar */}
        <StatusBar />
      </div>
    </div>
  );
}
