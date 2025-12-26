import { expect, test } from "../fixtures/base-fixtures";
import { clearStorage } from "../helpers/storage";

test.describe("Task CRUD Operations", () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the app
    await page.goto("/");

    // Clear storage to ensure clean state
    await clearStorage(page);

    // Reload to apply clean state
    await page.reload();

    // Wait for the app to be ready
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300); // Allow for Zustand hydration
  });

  test("should create task via quick add form", async ({ taskListPanel }) => {
    const taskTitle = "Test Task 1";

    // Add a new task
    await taskListPanel.addTask(taskTitle);

    // Verify task appears in the list
    await expect(taskListPanel.getTaskByTitle(taskTitle)).toBeVisible();

    // Verify task count
    const count = await taskListPanel.getTaskCount();
    expect(count).toBeGreaterThan(0);
  });

  test("should display empty state when no tasks exist", async ({ page }) => {
    // Check for empty state message in the task list
    await expect(
      page.getByRole("heading", { name: /no tasks/i }),
    ).toBeVisible();
    await expect(page.getByText("Select a task to view details")).toBeVisible();
  });

  test("should select task and show details", async ({
    page,
    taskListPanel,
    taskDetailsPanel,
  }) => {
    const taskTitle = "Selectable Task";

    // Create a task
    await taskListPanel.addTask(taskTitle);

    // Select the task
    await taskListPanel.selectTask(taskTitle);

    // Verify task is marked as selected
    await expect(taskListPanel.getSelectedTask()).toBeVisible();

    // Verify task details panel is visible (task title input should be visible)
    await expect(taskDetailsPanel.taskTitleInput).toBeVisible();
  });

  test("should create multiple tasks", async ({ taskListPanel }) => {
    const tasks = ["Task 1", "Task 2", "Task 3"];

    for (const taskTitle of tasks) {
      await taskListPanel.addTask(taskTitle);
    }

    // Verify all tasks are created
    const count = await taskListPanel.getTaskCount();
    expect(count).toBe(tasks.length);

    // Verify each task is visible
    for (const taskTitle of tasks) {
      await expect(taskListPanel.getTaskByTitle(taskTitle)).toBeVisible();
    }
  });

  test("should persist selected task after reload", async ({
    page,
    taskListPanel,
  }) => {
    const taskTitle = "Persistent Task";

    // Create and select a task
    await taskListPanel.addTask(taskTitle);
    await taskListPanel.selectTask(taskTitle);

    // Get the task ID
    const taskId = await taskListPanel.getFirstTaskId();

    // Reload the page
    await page.reload();
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);

    // Verify task is still selected
    const selectedTaskId = await page.evaluate(() => {
      const state = localStorage.getItem("task-management-storage");
      if (!state) return null;
      const parsed = JSON.parse(state);
      return parsed.state.selectedTaskId;
    });

    expect(selectedTaskId).toBe(taskId);
  });
});
