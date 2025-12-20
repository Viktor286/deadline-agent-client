import { useShallow } from "zustand/react/shallow";
import { calculateTaskProgress, sortByPosition } from "@/lib/taskUtils";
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
      return taskSubtasks.sort((a, b) => b.createdAt - a.createdAt);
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
  return useTaskStore(
    useShallow((state) => ({
      addTask: state.addTask,
      updateTask: state.updateTask,
      deleteTask: state.deleteTask,
      reorderTask: state.reorderTask,
    })),
  );
};

export const useSubtaskActions = () => {
  return useTaskStore(
    useShallow((state) => ({
      addSubtask: state.addSubtask,
      updateSubtask: state.updateSubtask,
      deleteSubtask: state.deleteSubtask,
      addSubtaskNote: state.addSubtaskNote,
      deleteSubtaskNote: state.deleteSubtaskNote,
    })),
  );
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
