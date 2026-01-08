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
import { useUIStore } from "@/store/useUIStore";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import type {
  ImperativePanelGroupHandle,
  ImperativePanelHandle,
} from "react-resizable-panels";

export default function Home() {
  const [isHydrated, setIsHydrated] = useState(false);
  const selectedProjectId = useSelectedProjectId();
  const selectedTaskId = useSelectedTaskId();
  const _selectedSubtaskId = useSelectedSubtaskIdForTask(selectedTaskId ?? "");
  const projects = useProjects();
  const taskListPanelRef = useRef<ImperativePanelHandle>(null);
  const panelGroupRef = useRef<ImperativePanelGroupHandle>(null);
  const [isTaskPanelCollapsed, setIsTaskPanelCollapsed] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  const { layout, setLayout, lastNonCollapsedLayout } = useUIStore();
  const { addProject } = useProjectActions();

  const handleToggle = () => {
    const panel = taskListPanelRef.current;
    const group = panelGroupRef.current;
    if (panel && group) {
      setIsAnimating(true);
      if (isTaskPanelCollapsed) {
        group.setLayout(lastNonCollapsedLayout);
      } else {
        panel.collapse();
      }
      setTimeout(() => setIsAnimating(false), 200);
    }
  };

  // Rehydrate persisted state on mount
  useEffect(() => {
    useTaskStore.persist.rehydrate();
    useUIStore.persist.rehydrate();
    setIsHydrated(true);
  }, []);

  // Sync collapsed state with layout after hydration
  useEffect(() => {
    if (isHydrated) {
      setIsTaskPanelCollapsed(layout[0] === 0);
    }
  }, [isHydrated, layout]);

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

  if (!isHydrated) {
    return null;
  }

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

        {/* Main content - Resizable three-column layout + Left Shelf Button */}
        <div className="flex-1 overflow-hidden flex flex-row pb-8">
          {/* Left Shelf Toggle Button */}
          <button
            type="button"
            onClick={handleToggle}
            className="w-12 border-r border-border bg-bg-depth-1 hover:bg-accent/50 transition-colors flex items-center justify-center z-10 group"
            aria-label={isTaskPanelCollapsed ? "Show Task List" : "Hide Task List"}
          >
            {isTaskPanelCollapsed ? (
              <PanelLeftOpen className="h-6 w-6 text-muted-foreground group-hover:text-foreground transition-colors" />
            ) : (
              <PanelLeftClose className="h-6 w-6 text-muted-foreground group-hover:text-foreground transition-colors" />
            )}
          </button>

          <div className="flex-1 min-w-0">
            <ResizablePanelGroup
              ref={panelGroupRef}
              direction="horizontal"
              onLayout={setLayout}
            >
              {/* Column 1: Task list */}
              <ResizablePanel
                ref={taskListPanelRef}
                defaultSize={layout[0]}
                minSize={10}
                maxSize={30}
                id="task-list-panel"
                collapsible={true}
                collapsedSize={0}
                onCollapse={() => setIsTaskPanelCollapsed(true)}
                onExpand={() => setIsTaskPanelCollapsed(false)}
                className={isAnimating ? "transition-all duration-200 ease-in-out" : ""}
              >
                <div className="h-full overflow-y-auto border-r border-border bg-bg-depth-1">
                  <TaskList projectId={selectedProjectId} />
                </div>
              </ResizablePanel>

              <ResizableHandle withHandle />

              {/* Column 2: Task details */}
              <ResizablePanel
                defaultSize={layout[1]}
                minSize={15}
                maxSize={40}
                id="task-details-panel"
                className={isAnimating ? "transition-all duration-200 ease-in-out" : ""}
              >
                <div className="h-full overflow-y-auto bg-bg-depth-2">
                  <TaskDetailsPanel />
                </div>
              </ResizablePanel>

              <ResizableHandle withHandle />

              {/* Column 3: Subtask details */}
              <ResizablePanel
                defaultSize={layout[2]}
                minSize={30}
                maxSize={80}
                id="subtask-details-panel"
                className={isAnimating ? "transition-all duration-200 ease-in-out" : ""}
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
