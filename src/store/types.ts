// Type definitions for task management system

export type NodeLabel = "M4" | "Air";

export type Priority = "high" | "medium" | "low";

export type TaskType =
  | "Experiment"
  | "Feature"
  | "QA"
  | "Bugfix"
  | "Release"
  | "Incident"
  | "POC"
  | "Optimization"
  | "Refactor";

export type SubtaskStatus = "planned" | "in_progress" | "done" | "on_hold";

export interface SubtaskNote {
  id: string;
  content: string;
  createdAt: number;
}

export interface Subtask {
  id: string;
  taskId: string;
  title: string;
  description: string;
  status: SubtaskStatus;
  cwd?: string;
  notes: SubtaskNote[];
  startedAt: number;
  createdAt: number;
  updatedAt: number;
  position: number;
}

export interface Task {
  id: string;
  taskCode: string;
  nodeLabel: NodeLabel;
  title: string;
  priority: Priority;
  position: number;
  taskType: TaskType;
  cwd?: string;
  scope: string;
  projectId: string;
  startedAt: number;
  difficulty: number;
  createdAt: number;
  updatedAt: number;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  color: string;
  createdAt: number;
}

// Store state interface
export interface TaskStore {
  // Data
  tasks: Task[];
  subtasks: Subtask[];
  projects: Project[];
  taskCodeCounter: number;
  selectedTaskId: string | null;
  selectedProjectId: string | null;
  selectedSubtaskIdByTask: Record<string, string | null>;

  // Task CRUD
  addTask: (
    data: Omit<
      Task,
      "id" | "taskCode" | "createdAt" | "updatedAt" | "position"
    >,
  ) => void;
  updateTask: (
    id: string,
    data: Partial<Omit<Task, "id" | "taskCode" | "createdAt">>,
  ) => void;
  deleteTask: (id: string) => void;
  reorderTask: (taskId: string, newPosition: number) => void;

  // Subtask CRUD
  addSubtask: (
    taskId: string,
    data: Omit<
      Subtask,
      "id" | "taskId" | "notes" | "createdAt" | "updatedAt" | "position"
    >,
  ) => void;
  updateSubtask: (
    id: string,
    data: Partial<Omit<Subtask, "id" | "taskId" | "createdAt">>,
  ) => void;
  deleteSubtask: (id: string) => void;
  reorderSubtask: (subtaskId: string, newPosition: number) => void;
  addSubtaskNote: (subtaskId: string, content: string) => void;
  deleteSubtaskNote: (subtaskId: string, noteId: string) => void;

  // Project CRUD
  addProject: (name: string, description: string, color: string) => void;
  updateProject: (
    id: string,
    data: Partial<Omit<Project, "id" | "createdAt">>,
  ) => void;
  deleteProject: (id: string) => void;

  // UI Actions
  selectTask: (id: string | null) => void;
  selectProject: (id: string | null) => void;
  selectSubtask: (taskId: string, subtaskId: string | null) => void;
  clearSubtaskSelectionForTask: (taskId: string) => void;
}
