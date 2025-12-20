import type {
  NodeLabel,
  Priority,
  SubtaskStatus,
  TaskType,
} from "@/store/types";

// Task Types
export const TASK_TYPES: TaskType[] = [
  "Feature",
  "Bugfix",
  "Experiment",
  "QA",
  "Release",
  "Incident",
  "POC",
  "Optimization",
  "Refactor",
];

// Priorities
export const PRIORITIES: Priority[] = ["high", "medium", "low"];

// Node Labels
export const NODE_LABELS: NodeLabel[] = ["M4", "Air"];

// Subtask Statuses
export const SUBTASK_STATUSES: SubtaskStatus[] = [
  "planned",
  "in_progress",
  "done",
  "on_hold",
];

// Position increment for new tasks
export const POSITION_INCREMENT = 1000;

// Storage key
export const TASK_STORAGE_KEY = "task-management-storage";

// Default project color
export const DEFAULT_PROJECT_COLORS = [
  "hsl(var(--chart-1))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

// Priority colors for badges
export const PRIORITY_COLORS: Record<
  Priority,
  "default" | "secondary" | "destructive" | "outline"
> = {
  high: "destructive",
  medium: "secondary",
  low: "outline",
};

// Subtask status colors
export const SUBTASK_STATUS_COLORS: Record<
  SubtaskStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  planned: "outline",
  in_progress: "default",
  done: "secondary",
  on_hold: "destructive",
};
