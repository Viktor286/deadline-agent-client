/**
 * Test data factory functions
 * Provides utilities to create test projects, tasks, and subtasks
 */

import type { TaskStore } from "@/store/types";

// Helper to generate unique IDs
function generateId(): string {
  return `test-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// Test Project
export const TEST_PROJECT = {
  id: "test-project-1",
  name: "E2E Test Project",
  description: "Project for E2E testing",
  color: "hsl(var(--chart-1))",
  createdAt: Date.now(),
};

// Test Task
export const TEST_TASK = {
  id: "test-task-1",
  taskCode: "T001",
  nodeLabel: "M4" as const,
  title: "Test Task",
  priority: "high" as "high" | "medium" | "low",
  taskType: "Feature" as "Feature" | "Bugfix" | "Refactor" | "Chore",
  scope: "E2E Testing",
  projectId: "test-project-1",
  position: 1000,
  startedAt: Date.now(),
  difficulty: 5,
  createdAt: Date.now(),
  updatedAt: Date.now(),
};

// Test Subtask
export const TEST_SUBTASK = {
  id: "test-subtask-1",
  taskId: "test-task-1",
  title: "Test Subtask",
  description: "Test Description",
  status: "planned" as "planned" | "in_progress" | "done" | "on_hold",
  notes: [],
  startedAt: Date.now(),
  position: 1000,
  createdAt: Date.now(),
  updatedAt: Date.now(),
};

/**
 * Create a test project with custom values
 */
export function createTestProject(
  overrides: Partial<typeof TEST_PROJECT> = {},
) {
  return {
    ...TEST_PROJECT,
    id: generateId(),
    createdAt: Date.now(),
    ...overrides,
  };
}

/**
 * Create a test task with custom values
 */
export function createTestTask(
  projectId: string,
  overrides: Partial<Omit<typeof TEST_TASK, "projectId">> = {},
) {
  return {
    ...TEST_TASK,
    id: generateId(),
    projectId,
    taskCode: `T${String(Math.floor(Math.random() * 1000)).padStart(3, "0")}`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  };
}

/**
 * Create a test subtask with custom values
 */
export function createTestSubtask(
  taskId: string,
  overrides: Partial<Omit<typeof TEST_SUBTASK, "taskId">> = {},
) {
  return {
    ...TEST_SUBTASK,
    id: generateId(),
    taskId,
    notes: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides,
  };
}

/**
 * Create a test note
 */
export function createTestNote(content: string) {
  return {
    id: generateId(),
    content,
    createdAt: Date.now(),
  };
}

/**
 * Create a complete test data set with project, tasks, and subtasks
 */
export function createTestDataSet() {
  const project = createTestProject({ name: "Test Project" });

  const task1 = createTestTask(project.id, {
    title: "Task 1",
    priority: "high",
    taskType: "Feature",
  });

  const task2 = createTestTask(project.id, {
    title: "Task 2",
    priority: "medium",
    taskType: "Bugfix",
  });

  const subtask1 = createTestSubtask(task1.id, {
    title: "Subtask 1",
    status: "planned",
  });

  const subtask2 = createTestSubtask(task1.id, {
    title: "Subtask 2",
    status: "in_progress",
  });

  const subtask3 = createTestSubtask(task2.id, {
    title: "Subtask 3",
    status: "done",
  });

  return {
    project,
    tasks: [task1, task2],
    subtasks: [subtask1, subtask2, subtask3],
  };
}

/**
 * Create a minimal task store state for testing
 */
type TaskStoreState = Pick<
  TaskStore,
  | "projects"
  | "tasks"
  | "subtasks"
  | "taskCodeCounter"
  | "selectedProjectId"
  | "selectedTaskId"
  | "selectedSubtaskIdByTask"
>;

export function createTestStoreState(overrides: Partial<TaskStoreState> = {}) {
  const { project, tasks, subtasks } = createTestDataSet();

  return {
    projects: [project],
    tasks,
    subtasks,
    taskCodeCounter: tasks.length,
    selectedProjectId: project.id,
    selectedTaskId: null,
    selectedSubtaskIdByTask: {},
    ...overrides,
  };
}

/**
 * Create export data format (matches the export functionality)
 */
export function createTestExportData() {
  const storeState = createTestStoreState();

  return {
    version: 1,
    state: storeState,
  };
}
