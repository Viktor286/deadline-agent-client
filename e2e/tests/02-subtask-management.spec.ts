import { expect, test } from "../fixtures/base-fixtures";
import { clearStorage } from "../helpers/storage";

test.describe("Subtask Management", () => {
  test.beforeEach(async ({ page, taskListPanel }) => {
    // Navigate and clear storage
    await page.goto("/");
    await clearStorage(page);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(300);

    // Create and select a parent task
    await taskListPanel.addTask("Parent Task");
    await taskListPanel.selectFirstTask();
  });

  test("should create subtask", async ({ taskDetailsPanel }) => {
    const subtaskTitle = "New Subtask";

    // Add subtask
    await taskDetailsPanel.addSubtask(subtaskTitle);

    // Verify subtask appears
    await expect(
      taskDetailsPanel.getSubtaskByTitle(subtaskTitle),
    ).toBeVisible();

    // Verify subtask count
    const count = await taskDetailsPanel.getSubtaskCount();
    expect(count).toBe(1);
  });

  test("should create subtask with description", async ({
    taskDetailsPanel,
  }) => {
    const subtaskTitle = "Subtask with Description";
    const subtaskDescription = "This is a detailed description";

    // Add subtask with description
    await taskDetailsPanel.addSubtask(subtaskTitle, subtaskDescription);

    // Verify subtask appears
    await expect(
      taskDetailsPanel.getSubtaskByTitle(subtaskTitle),
    ).toBeVisible();
  });

  test("should change subtask status", async ({
    page,
    taskDetailsPanel,
    subtaskDetailsPanel,
  }) => {
    // Add a subtask
    await taskDetailsPanel.addSubtask("Status Test Subtask");

    // Select the subtask
    await taskDetailsPanel.selectFirstSubtask();

    // Change status to "in_progress" (use the actual value, not display text)
    await subtaskDetailsPanel.changeStatus("in_progress");

    // Wait a moment for the status to update
    await page.waitForTimeout(300);

    // Verify status change (look for the status badge in the subtask item)
    const subtaskItem = taskDetailsPanel.getSubtaskByTitle(
      "Status Test Subtask",
    );
    await expect(subtaskItem).toContainText("in progress");
  });

  test("should update subtask title", async ({
    taskDetailsPanel,
    subtaskDetailsPanel,
  }) => {
    const originalTitle = "Original Title";
    const newTitle = "Updated Title";

    // Create and select subtask
    await taskDetailsPanel.addSubtask(originalTitle);
    await taskDetailsPanel.selectFirstSubtask();

    // Update title
    await subtaskDetailsPanel.updateTitle(newTitle);

    // Verify title is updated in the subtask list
    await expect(taskDetailsPanel.getSubtaskByTitle(newTitle)).toBeVisible();
    await expect(
      taskDetailsPanel.getSubtaskByTitle(originalTitle),
    ).not.toBeVisible();
  });

  test("should update subtask description", async ({
    taskDetailsPanel,
    subtaskDetailsPanel,
  }) => {
    const description = "Updated description content";

    // Create and select subtask
    await taskDetailsPanel.addSubtask("Test Subtask");
    await taskDetailsPanel.selectFirstSubtask();

    // Update description
    await subtaskDetailsPanel.updateDescription(description);

    // Verify description is updated (input should have new value)
    await expect(subtaskDetailsPanel.descriptionTextarea).toHaveValue(
      description,
    );
  });

  test("should delete subtask", async ({
    page,
    taskDetailsPanel,
    subtaskDetailsPanel,
  }) => {
    const subtaskTitle = "To Be Deleted";

    // Create subtask
    await taskDetailsPanel.addSubtask(subtaskTitle);

    // Verify it exists
    expect(await taskDetailsPanel.getSubtaskCount()).toBe(1);

    // Select and delete
    await taskDetailsPanel.selectFirstSubtask();

    // Listen for confirmation dialog and accept it
    page.on("dialog", (dialog) => dialog.accept());

    await subtaskDetailsPanel.deleteSubtask();

    // Wait for deletion to complete
    await page.waitForTimeout(300);

    // Verify subtask is deleted
    const count = await taskDetailsPanel.getSubtaskCount();
    expect(count).toBe(0);
  });

  test("should create multiple subtasks", async ({ taskDetailsPanel }) => {
    const subtasks = ["Subtask 1", "Subtask 2", "Subtask 3"];

    // Create multiple subtasks
    for (const title of subtasks) {
      await taskDetailsPanel.addSubtask(title);
    }

    // Verify all are created
    const count = await taskDetailsPanel.getSubtaskCount();
    expect(count).toBe(subtasks.length);

    // Verify each is visible
    for (const title of subtasks) {
      await expect(taskDetailsPanel.getSubtaskByTitle(title)).toBeVisible();
    }
  });

  test("should show progress based on subtask statuses", async ({
    page,
    taskDetailsPanel,
    subtaskDetailsPanel,
  }) => {
    // Create 2 subtasks
    await taskDetailsPanel.addSubtask("Subtask 1");
    await taskDetailsPanel.addSubtask("Subtask 2");

    // Initially should be 0% (both planned)
    let progress = await taskDetailsPanel.getProgress();
    expect(progress).toBe(0);

    // Mark first one as done
    await taskDetailsPanel.selectSubtask("Subtask 1");
    await subtaskDetailsPanel.changeStatus("done");

    // Should be 50%
    progress = await taskDetailsPanel.getProgress();
    expect(progress).toBe(50);

    // Mark second one as done
    await taskDetailsPanel.selectSubtask("Subtask 2");
    await subtaskDetailsPanel.changeStatus("done");

    // Should be 100%
    progress = await taskDetailsPanel.getProgress();
    expect(progress).toBe(100);
  });
});
