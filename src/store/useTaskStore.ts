import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import {
  DEFAULT_PROJECT_COLORS,
  POSITION_INCREMENT,
  TASK_STORAGE_KEY,
} from "@/lib/constants";
import {
  generateId,
  generateTaskCode,
  getMaxPosition,
  getMinPosition,
  getRandomColor,
} from "@/lib/taskUtils";
import type { TaskStore } from "./types";

export const useTaskStore = create<TaskStore>()(
  persist(
    immer((set, _get) => ({
      // Initial state
      tasks: [],
      subtasks: [],
      projects: [],
      taskCodeCounter: 1,
      selectedTaskId: null,
      selectedProjectId: null,
      selectedSubtaskIdByTask: {},

      // Task CRUD operations
      addTask: (data) =>
        set((state) => {
          const taskCode = generateTaskCode(state.taskCodeCounter);
          const minPosition = getMinPosition(state.tasks);

          state.tasks.push({
            ...data,
            id: generateId(),
            taskCode,
            position: minPosition - POSITION_INCREMENT,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          });
          state.taskCodeCounter += 1;
        }),

      updateTask: (id, data) =>
        set((state) => {
          const taskIndex = state.tasks.findIndex((t) => t.id === id);
          if (taskIndex !== -1) {
            state.tasks[taskIndex] = {
              ...state.tasks[taskIndex],
              ...data,
              updatedAt: Date.now(),
            };
          }
        }),

      deleteTask: (id) =>
        set((state) => {
          state.tasks = state.tasks.filter((t) => t.id !== id);
          state.subtasks = state.subtasks.filter((s) => s.taskId !== id);
          if (state.selectedTaskId === id) {
            state.selectedTaskId = null;
          }
          // Clean up subtask selection for this task
          delete state.selectedSubtaskIdByTask[id];
        }),

      reorderTask: (taskId, newPosition) =>
        set((state) => {
          const taskIndex = state.tasks.findIndex((t) => t.id === taskId);
          if (taskIndex !== -1) {
            state.tasks[taskIndex].position = newPosition;
            state.tasks[taskIndex].updatedAt = Date.now();
          }
        }),

      // Subtask CRUD operations
      addSubtask: (taskId, data) =>
        set((state) => {
          const taskSubtasks = state.subtasks.filter(
            (s) => s.taskId === taskId,
          );
          const minPosition = getMinPosition(taskSubtasks);

          state.subtasks.push({
            ...data,
            id: generateId(),
            taskId,
            notes: [],
            position: minPosition - POSITION_INCREMENT,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          });
        }),

      updateSubtask: (id, data) =>
        set((state) => {
          const subtaskIndex = state.subtasks.findIndex((s) => s.id === id);
          if (subtaskIndex !== -1) {
            state.subtasks[subtaskIndex] = {
              ...state.subtasks[subtaskIndex],
              ...data,
              updatedAt: Date.now(),
            };
          }
        }),

      deleteSubtask: (id) =>
        set((state) => {
          const subtask = state.subtasks.find((s) => s.id === id);
          state.subtasks = state.subtasks.filter((s) => s.id !== id);

          // Clear selection if this subtask was selected
          if (subtask) {
            const selectedId = state.selectedSubtaskIdByTask[subtask.taskId];
            if (selectedId === id) {
              state.selectedSubtaskIdByTask[subtask.taskId] = null;
            }
          }
        }),

      reorderSubtask: (subtaskId, newPosition) =>
        set((state) => {
          const subtaskIndex = state.subtasks.findIndex(
            (s) => s.id === subtaskId,
          );
          if (subtaskIndex !== -1) {
            state.subtasks[subtaskIndex].position = newPosition;
            state.subtasks[subtaskIndex].updatedAt = Date.now();
          }
        }),

      addSubtaskNote: (subtaskId, content) =>
        set((state) => {
          const subtaskIndex = state.subtasks.findIndex(
            (s) => s.id === subtaskId,
          );
          if (subtaskIndex !== -1) {
            state.subtasks[subtaskIndex].notes.push({
              id: generateId(),
              content: content.trim(),
              createdAt: Date.now(),
            });
            state.subtasks[subtaskIndex].updatedAt = Date.now();
          }
        }),

      deleteSubtaskNote: (subtaskId, noteId) =>
        set((state) => {
          const subtaskIndex = state.subtasks.findIndex(
            (s) => s.id === subtaskId,
          );
          if (subtaskIndex !== -1) {
            state.subtasks[subtaskIndex].notes = state.subtasks[
              subtaskIndex
            ].notes.filter((n) => n.id !== noteId);
            state.subtasks[subtaskIndex].updatedAt = Date.now();
          }
        }),

      // Project CRUD operations
      addProject: (name, description, color) =>
        set((state) => {
          const newProject = {
            id: generateId(),
            name: name.trim(),
            description: description.trim(),
            color: color || getRandomColor(DEFAULT_PROJECT_COLORS),
            createdAt: Date.now(),
          };
          state.projects.push(newProject);

          // Auto-select if first project
          if (state.projects.length === 1) {
            state.selectedProjectId = newProject.id;
          }
        }),

      updateProject: (id, data) =>
        set((state) => {
          const projectIndex = state.projects.findIndex((p) => p.id === id);
          if (projectIndex !== -1) {
            state.projects[projectIndex] = {
              ...state.projects[projectIndex],
              ...data,
            };
          }
        }),

      deleteProject: (id) =>
        set((state) => {
          state.projects = state.projects.filter((p) => p.id !== id);
          // Remove tasks associated with this project
          state.tasks = state.tasks.filter((t) => t.projectId !== id);
          if (state.selectedProjectId === id) {
            state.selectedProjectId = state.projects[0]?.id ?? null;
          }
        }),

      // UI Actions
      selectTask: (id) =>
        set((state) => {
          state.selectedTaskId = id;
        }),

      selectProject: (id) =>
        set((state) => {
          state.selectedProjectId = id;
        }),

      selectSubtask: (taskId, subtaskId) =>
        set((state) => {
          state.selectedSubtaskIdByTask[taskId] = subtaskId;
        }),

      clearSubtaskSelectionForTask: (taskId) =>
        set((state) => {
          delete state.selectedSubtaskIdByTask[taskId];
        }),
    })),
    {
      name: TASK_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: 1,
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          console.error("Failed to rehydrate task store:", error);
        } else if (state) {
          // Auto-select first project if none selected
          if (!state.selectedProjectId && state.projects.length > 0) {
            state.selectedProjectId = state.projects[0].id;
          }
        }
      },
    },
  ),
);
