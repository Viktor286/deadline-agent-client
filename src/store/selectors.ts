import { useShallow } from "zustand/react/shallow";
import { useCallback } from "react";
import { calculateTaskProgress, sortByPosition } from "@/lib/taskUtils";
import { useTerminalStore } from "@/modules/terminal-module/store/useTerminalStore";
import type { Project, Subtask, Task } from "./types";
import { useTaskStore } from "./useTaskStore";

// Task selectors
export const useTask = (taskId: string | null): Task | undefined => {
  return useTaskStore((state) => state.tasks.find((t) => t.id === taskId));
};

export const useTasks = (): Task[] => {
  return useTaskStore(useShallow((state) => sortByPosition(state.tasks)));
};

export const useTasksByProject = (projectId: string | null): Task[] => {
  return useTaskStore(
    useShallow((state) => {
      const filtered = projectId
        ? state.tasks.filter((t) => t.projectId === projectId)
        : state.tasks;
      return sortByPosition(filtered);
    }),
  );
};

export const useSelectedTask = (): Task | undefined => {
  return useTaskStore((state) => {
    const id = state.selectedTaskId;
    return state.tasks.find((t) => t.id === id);
  });
};

// Subtask selectors
export const useSubtasksByTask = (taskId: string): Subtask[] => {
  return useTaskStore(
    useShallow((state) => {
      const taskSubtasks = state.subtasks.filter((s) => s.taskId === taskId);
      return sortByPosition(taskSubtasks);
    }),
  );
};

export const useSubtask = (subtaskId: string): Subtask | undefined => {
  return useTaskStore((state) =>
    state.subtasks.find((s) => s.id === subtaskId),
  );
};

// Get the selected subtask ID for a specific task
export const useSelectedSubtaskIdForTask = (taskId: string): string | null => {
  return useTaskStore((state) => state.selectedSubtaskIdByTask[taskId] ?? null);
};

// Get the actual selected subtask object for the current task
export const useSelectedSubtask = (): Subtask | undefined => {
  return useTaskStore((state) => {
    const taskId = state.selectedTaskId;
    if (!taskId) return undefined;

    const subtaskId = state.selectedSubtaskIdByTask[taskId];
    if (!subtaskId) return undefined;

    return state.subtasks.find((s) => s.id === subtaskId);
  });
};

// Computed task values
export const useTaskProgress = (taskId: string): number => {
  return useTaskStore((state) => {
    const taskSubtasks = state.subtasks.filter((s) => s.taskId === taskId);
    return calculateTaskProgress(taskSubtasks);
  });
};

export const useTaskSubtaskCount = (taskId: string): number => {
  return useTaskStore(
    (state) => state.subtasks.filter((s) => s.taskId === taskId).length,
  );
};

// Project selectors
export const useProjects = (): Project[] => {
  return useTaskStore(useShallow((state) => state.projects));
};

export const useProject = (projectId: string | null): Project | undefined => {
  return useTaskStore((state) =>
    state.projects.find((p) => p.id === projectId),
  );
};

export const useSelectedProject = (): Project | undefined => {
  return useTaskStore((state) => {
    const id = state.selectedProjectId;
    return state.projects.find((p) => p.id === id);
  });
};

// UI state selectors
export const useSelectedTaskId = (): string | null => {
  return useTaskStore((state) => state.selectedTaskId);
};

export const useSelectedProjectId = (): string | null => {
  return useTaskStore((state) => state.selectedProjectId);
};

// Action selectors (stable references using useShallow)
export const useTaskActions = () => {
  const store = useTaskStore(
    useShallow((state) => ({
      addTask: state.addTask,
      updateTask: state.updateTask,
      deleteTask: state.deleteTask,
      reorderTask: state.reorderTask,
    })),
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      // 1. Find all subtasks for this task to clean up their sessions
      const subtasks = useTaskStore
        .getState()
        .subtasks.filter((s) => s.taskId === taskId);

      // 2. Destroy sessions for each subtask
      const terminalStore = useTerminalStore.getState();
      subtasks.forEach((subtask) => {
        const sessions = terminalStore.getTerminalsForSubtask(subtask.id);
        sessions.forEach((session) => {
          terminalStore.sendMessage({
            type: "destroy_session",
            sessionId: session.sessionId,
          });
        });
      });

      // 3. Delete task from store
      store.deleteTask(taskId);
    },
    [store.deleteTask],
  );

  return { ...store, deleteTask };
};

export const useSubtaskActions = () => {
  const store = useTaskStore(
    useShallow((state) => ({
      addSubtask: state.addSubtask,
      updateSubtask: state.updateSubtask,
      deleteSubtask: state.deleteSubtask,
      addSubtaskNote: state.addSubtaskNote,
      deleteSubtaskNote: state.deleteSubtaskNote,
    })),
  );

  const deleteSubtask = useCallback(
    (subtaskId: string) => {
      // 1. Destroy sessions for this subtask
      const terminalStore = useTerminalStore.getState();
      const sessions = terminalStore.getTerminalsForSubtask(subtaskId);
      sessions.forEach((session) => {
        terminalStore.sendMessage({
          type: "destroy_session",
          sessionId: session.sessionId,
        });
      });

      // 2. Delete subtask from store
      store.deleteSubtask(subtaskId);
    },
    [store.deleteSubtask],
  );

  return { ...store, deleteSubtask };
};

export const useProjectActions = () => {
  return useTaskStore(
    useShallow((state) => ({
      addProject: state.addProject,
      updateProject: state.updateProject,
      deleteProject: state.deleteProject,
    })),
  );
};

export const useUIActions = () => {
  return useTaskStore(
    useShallow((state) => ({
      selectTask: state.selectTask,
      selectProject: state.selectProject,
      selectSubtask: state.selectSubtask,
      clearSubtaskSelectionForTask: state.clearSubtaskSelectionForTask,
    })),
  );
};
