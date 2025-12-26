import { test as base, type Page } from "@playwright/test";
import { clearStorage } from "../helpers/storage";
import { waitForHydration } from "../helpers/waiters";
import { SubtaskDetailsPanel } from "../page-objects/SubtaskDetailsPanel";
import { TaskDetailsPanel } from "../page-objects/TaskDetailsPanel";
import { TaskListPanel } from "../page-objects/TaskListPanel";

/**
 * Custom fixtures for E2E tests
 * Provides pre-configured page objects and setup
 */

type CustomFixtures = {
  /**
   * Clean page that navigates to the app and clears storage
   */
  cleanPage: Page;

  /**
   * Task List Panel page object (left panel)
   */
  taskListPanel: TaskListPanel;

  /**
   * Task Details Panel page object (middle panel)
   */
  taskDetailsPanel: TaskDetailsPanel;

  /**
   * Subtask Details Panel page object (right panel)
   */
  subtaskDetailsPanel: SubtaskDetailsPanel;
};

/**
 * Extended test with custom fixtures
 */
export const test = base.extend<CustomFixtures>({
  /**
   * Clean page fixture - navigates to app and clears storage
   */
  cleanPage: async ({ page }, use) => {
    // Navigate to the app
    await page.goto("/");

    // Clear all storage
    await clearStorage(page);

    // Reload to ensure clean state
    await page.reload();

    // Wait for hydration
    await waitForHydration(page);

    await use(page);
  },

  /**
   * Task List Panel page object
   */
  taskListPanel: async ({ page }, use) => {
    const taskListPanel = new TaskListPanel(page);
    await use(taskListPanel);
  },

  /**
   * Task Details Panel page object
   */
  taskDetailsPanel: async ({ page }, use) => {
    const taskDetailsPanel = new TaskDetailsPanel(page);
    await use(taskDetailsPanel);
  },

  /**
   * Subtask Details Panel page object
   */
  subtaskDetailsPanel: async ({ page }, use) => {
    const subtaskDetailsPanel = new SubtaskDetailsPanel(page);
    await use(subtaskDetailsPanel);
  },
});

/**
 * Export expect from Playwright for convenience
 */
export { expect } from "@playwright/test";
