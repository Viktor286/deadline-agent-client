import type { Subtask } from "@/store/types";
import { POSITION_INCREMENT } from "./constants";

// UUID generation with fallback for older browsers
export const generateId = (): string => {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback UUID v4 generator
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

// Calculate new position when reordering
export const calculateNewPosition = (
  items: { position: number }[],
  oldIndex: number,
  newIndex: number,
): number => {
  if (oldIndex === newIndex) {
    return items[oldIndex].position;
  }

  // Moving to the start
  if (newIndex === 0) {
    return items[0].position - POSITION_INCREMENT;
  }

  // Moving to the end
  if (newIndex === items.length - 1) {
    return items[items.length - 1].position + POSITION_INCREMENT;
  }

  // Moving between items - calculate average
  if (oldIndex < newIndex) {
    // Moving down
    const nextPos =
      items[newIndex + 1]?.position ??
      items[newIndex].position + POSITION_INCREMENT;
    return (items[newIndex].position + nextPos) / 2;
  } else {
    // Moving up
    const prevPos =
      items[newIndex - 1]?.position ??
      items[newIndex].position - POSITION_INCREMENT;
    return (prevPos + items[newIndex].position) / 2;
  }
};

// Get maximum position from array
export const getMaxPosition = (items: { position: number }[]): number => {
  if (items.length === 0) return 0;
  return Math.max(...items.map((item) => item.position));
};

// Get minimum position from array
export const getMinPosition = (items: { position: number }[]): number => {
  if (items.length === 0) return 0;
  return Math.min(...items.map((item) => item.position));
};

// Generate task code from counter
export const generateTaskCode = (counter: number): string => {
  return `TASK-${String(counter).padStart(3, "0")}`;
};

// Calculate task progress from subtasks
export const calculateTaskProgress = (subtasks: Subtask[]): number => {
  if (subtasks.length === 0) return 0;
  const doneCount = subtasks.filter((s) => s.status === "done").length;
  return Math.round((doneCount / subtasks.length) * 100);
};

// Sort tasks by position
export const sortByPosition = <T extends { position: number }>(
  items: T[],
): T[] => {
  return [...items].sort((a, b) => a.position - b.position);
};

// Get a random color from available colors
export const getRandomColor = (colors: string[]): string => {
  return colors[Math.floor(Math.random() * colors.length)];
};

// Validate task data
export const isValidTaskTitle = (title: string): boolean => {
  return title.trim().length > 0;
};

// Format timestamp to readable date
export const formatDate = (timestamp: number): string => {
  return new Date(timestamp).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

// Format timestamp to readable date and time
export const formatDateTime = (timestamp: number): string => {
  return new Date(timestamp).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};
