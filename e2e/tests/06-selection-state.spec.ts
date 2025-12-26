import { expect, test } from "../fixtures/base-fixtures";
import { clearStorage } from "../helpers/storage";

test.describe("Selection State Management", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await clearStorage(page);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);
  });

  test("should sync task selection across panels", async ({
    taskListPanel,
    taskDetailsPanel,
  }) => {
    // Create two tasks
    await taskListPanel.addTask("Task A");
    await taskListPanel.addTask("Task B");

    // Select Task A
    await taskListPanel.selectTask("Task A");

    // Verify Task A is selected
    const selectedTask = await taskListPanel.getSelectedTask();
    await expect(selectedTask).toContainText("Task A");

    // Verify task details panel shows Task A
    await expect(taskDetailsPanel.taskTitleInput).toBeVisible();
  });

  test("should sync subtask selection", async ({
    taskListPanel,
    taskDetailsPanel,
    subtaskDetailsPanel,
  }) => {
    // Create task and subtasks
    await taskListPanel.addTask("Parent");
    await taskListPanel.selectFirstTask();

    await taskDetailsPanel.addSubtask("Child 1");
    await taskDetailsPanel.addSubtask("Child 2");

    // Select Child 2
    await taskDetailsPanel.selectSubtask("Child 2");

    // Verify subtask details panel shows Child 2
    await expect(subtaskDetailsPanel.titleInput).toHaveValue("Child 2");
  });

  test("should maintain subtask selection per task", async ({
    taskListPanel,
    taskDetailsPanel,
    subtaskDetailsPanel,
  }) => {
    // Create Task 1 with subtask
    await taskListPanel.addTask("Task 1");
    await taskListPanel.selectTask("Task 1");
    await taskDetailsPanel.addSubtask("Subtask 1A");
    await taskDetailsPanel.selectSubtask("Subtask 1A");

    // Verify Subtask 1A is selected
    await expect(subtaskDetailsPanel.titleInput).toHaveValue("Subtask 1A");

    // Create Task 2 with subtask
    await taskListPanel.addTask("Task 2");
    await taskListPanel.selectTask("Task 2");
    await taskDetailsPanel.addSubtask("Subtask 2A");
    await taskDetailsPanel.selectSubtask("Subtask 2A");

    // Verify Subtask 2A is now selected
    await expect(subtaskDetailsPanel.titleInput).toHaveValue("Subtask 2A");

    // Switch back to Task 1
    await taskListPanel.selectTask("Task 1");

    // Should restore Subtask 1A selection
    await expect(subtaskDetailsPanel.titleInput).toHaveValue("Subtask 1A");
  });

  test("should handle task selection with keyboard", async ({
    page,
    taskListPanel,
  }) => {
    // Create a task
    await taskListPanel.addTask("Keyboard Task");

    // Find the task card
    const taskCard = taskListPanel.getTaskByTitle("Keyboard Task");

    // Focus the task card
    await taskCard.focus();

    // Press Enter to select
    await page.keyboard.press("Enter");

    // Verify task is selected
    await expect(taskListPanel.getSelectedTask()).toBeVisible();
  });
});
