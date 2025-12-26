import { useCallback } from "react";
import { useShallow } from "zustand/react/shallow";
import { useTerminalStore } from "@/modules/terminal-module/store/useTerminalStore";
import { useTaskStore } from "@/store/useTaskStore";

// Task Actions
export const useTaskActions = () => {
  const {
    addTask,
    updateTask,
    reorderTask,
    deleteTask: storeDeleteTask,
  } = useTaskStore(
    useShallow((state) => ({
      addTask: state.addTask,
      updateTask: state.updateTask,
      reorderTask: state.reorderTask,
      deleteTask: state.deleteTask,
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
      storeDeleteTask(taskId);
    },
    [storeDeleteTask],
  );

  return {
    addTask,
    updateTask,
    deleteTask,
    reorderTask,
  };
};

// Subtask Actions
export const useSubtaskActions = () => {
  const {
    addSubtask,
    updateSubtask,
    deleteSubtask: storeDeleteSubtask,
    addSubtaskNote,
    deleteSubtaskNote,
  } = useTaskStore(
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
      storeDeleteSubtask(subtaskId);
    },
    [storeDeleteSubtask],
  );

  return {
    addSubtask,
    updateSubtask,
    deleteSubtask,
    addSubtaskNote,
    deleteSubtaskNote,
  };
};

// Project Actions
export const useProjectActions = () => {
  return useTaskStore(
    useShallow((state) => ({
      addProject: state.addProject,
      updateProject: state.updateProject,
      deleteProject: state.deleteProject,
    })),
  );
};

// UI Actions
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
