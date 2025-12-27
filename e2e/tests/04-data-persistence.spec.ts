import type { Subtask, Task, TaskStore } from "@/store/types";
import { expect, test } from "../fixtures/base-fixtures";
import { clearStorage, getTaskStoreState } from "../helpers/storage";
import { waitForHydration } from "../helpers/waiters";

function getTypedState(
  storeData: Awaited<ReturnType<typeof getTaskStoreState>>,
): TaskStore {
  if (!storeData?.state) {
    throw new Error("Expected task store state to be available");
  }
  return storeData.state as unknown as TaskStore;
}

test.describe("Data Persistence", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await clearStorage(page);
    await page.reload();
    await waitForHydration(page);
  });

  test("should persist tasks to LocalStorage", async ({
    page,
    taskListPanel,
  }) => {
    const taskTitle = "Persistent Task";

    // Create a task
    await taskListPanel.addTask(taskTitle);

    // Wait for persistence
    await page.waitForTimeout(200);

    // Verify task is in LocalStorage
    const storeData = await getTaskStoreState(page);
    expect(storeData).toBeDefined();
    expect(storeData?.state).toBeDefined();

    const state = getTypedState(storeData);
    expect(state.tasks).toBeDefined();
    expect(state.tasks.length).toBe(1);
    expect(state.tasks[0].title).toBe(taskTitle);
  });

  test("should restore state after page reload", async ({
    page,
    taskListPanel,
  }) => {
    // Create multiple tasks
    await taskListPanel.addTask("Task 1");
    await taskListPanel.addTask("Task 2");
    await taskListPanel.addTask("Task 3");

    // Wait for persistence
    await page.waitForTimeout(300);

    // Get state before reload
    const storeDataBefore = await getTaskStoreState(page);
    const stateBefore = getTypedState(storeDataBefore);

    // Reload page
    await page.reload();
    await waitForHydration(page);

    // Get state after reload
    const storeDataAfter = await getTaskStoreState(page);
    const stateAfter = getTypedState(storeDataAfter);

    // Verify state is restored
    expect(stateAfter.tasks.length).toBe(stateBefore.tasks.length);
    expect(stateAfter.tasks[0].title).toBe("Task 1");
    expect(stateAfter.tasks[1].title).toBe("Task 2");
    expect(stateAfter.tasks[2].title).toBe("Task 3");

    // Verify tasks are visible in UI
    await expect(taskListPanel.getTaskByTitle("Task 1")).toBeVisible();
    await expect(taskListPanel.getTaskByTitle("Task 2")).toBeVisible();
    await expect(taskListPanel.getTaskByTitle("Task 3")).toBeVisible();
  });

  test("should persist subtasks and their status", async ({
    page,
    taskListPanel,
    taskDetailsPanel,
    subtaskDetailsPanel,
  }) => {
    // Create a task and subtasks
    await taskListPanel.addTask("Parent Task");
    await taskListPanel.selectFirstTask();

    await taskDetailsPanel.addSubtask("Subtask 1");
    await taskDetailsPanel.addSubtask("Subtask 2");

    // Change status of first subtask
    await taskDetailsPanel.selectSubtask("Subtask 1");
    await subtaskDetailsPanel.changeStatus("in_progress");

    // Wait for persistence
    await page.waitForTimeout(300);

    // Reload page
    await page.reload();
    await waitForHydration(page);

    // Select the task again
    await taskListPanel.selectFirstTask();

    // Verify subtasks are restored
    expect(await taskDetailsPanel.getSubtaskCount()).toBe(2);

    // Verify subtask status is restored
    const subtaskItem = taskDetailsPanel.getSubtaskByTitle("Subtask 1");
    await expect(subtaskItem).toContainText("in progress");
  });

  test("should persist task selection state", async ({
    page,
    taskListPanel,
  }) => {
    // Create multiple tasks
    await taskListPanel.addTask("Task A");
    await taskListPanel.addTask("Task B");
    await taskListPanel.addTask("Task C");

    // Select Task B
    await taskListPanel.selectTask("Task B");

    // Wait for persistence
    await page.waitForTimeout(300);

    // Get selected task ID before reload
    const storeDataBefore = await getTaskStoreState(page);
    const stateBefore = getTypedState(storeDataBefore);
    const selectedTaskIdBefore = stateBefore.selectedTaskId;

    // Reload page
    await page.reload();
    await waitForHydration(page);

    // Verify Task B is still selected in LocalStorage
    const storeDataAfter = await getTaskStoreState(page);
    const stateAfter = getTypedState(storeDataAfter);
    expect(stateAfter.selectedTaskId).toBe(selectedTaskIdBefore);

    // Verify selected state is visible in the task list
    const selectedCard = taskListPanel.page.locator(
      '[data-testid="task-card"][aria-selected="true"]',
    );
    await expect(selectedCard).toBeVisible();
    await expect(selectedCard).toContainText("Task B");
  });

  test("should persist subtask selection per task", async ({
    page,
    taskListPanel,
    taskDetailsPanel,
  }) => {
    // Create Task 1 with subtasks
    await taskListPanel.addTask("Task 1");
    await taskListPanel.selectFirstTask();
    await taskDetailsPanel.addSubtask("T1 Subtask 1");
    await taskDetailsPanel.addSubtask("T1 Subtask 2");
    await taskDetailsPanel.selectSubtask("T1 Subtask 2");

    // Create Task 2 with subtasks
    await taskListPanel.addTask("Task 2");
    await taskListPanel.selectTask("Task 2");
    await taskDetailsPanel.addSubtask("T2 Subtask 1");
    await taskDetailsPanel.selectFirstSubtask();

    // Wait for persistence
    await page.waitForTimeout(300);

    // Get state before reload including specific subtask IDs
    const storeDataBefore = await getTaskStoreState(page);
    const stateBefore = getTypedState(storeDataBefore);
    const selectionMapBefore = stateBefore.selectedSubtaskIdByTask;

    // Get the task IDs to verify selection
    const task1 = stateBefore.tasks.find((t: Task) => t.title === "Task 1");
    const task2 = stateBefore.tasks.find((t: Task) => t.title === "Task 2");
    const t1Subtask2 = stateBefore.subtasks.find(
      (s: Subtask) => s.title === "T1 Subtask 2",
    );
    const t2Subtask1 = stateBefore.subtasks.find(
      (s: Subtask) => s.title === "T2 Subtask 1",
    );
    if (!task1 || !task2 || !t1Subtask2 || !t2Subtask1) {
      throw new Error("Expected tasks and subtasks to exist in store");
    }

    // Reload page
    await page.reload();
    await waitForHydration(page);

    // Verify subtask selection is restored in LocalStorage
    const storeDataAfter = await getTaskStoreState(page);
    const stateAfter = getTypedState(storeDataAfter);
    expect(stateAfter.selectedSubtaskIdByTask).toEqual(selectionMapBefore);

    // Verify the specific selections are correct
    expect(stateAfter.selectedSubtaskIdByTask[task1.id]).toBe(t1Subtask2.id);
    expect(stateAfter.selectedSubtaskIdByTask[task2.id]).toBe(t2Subtask1.id);
  });

  test("should handle empty state gracefully", async ({ page }) => {
    // Clear everything
    await clearStorage(page);
    await page.reload();
    await waitForHydration(page);

    // Wait a bit for state to initialize
    await page.waitForTimeout(300);

    // Verify no error occurred
    const storeData = await getTaskStoreState(page);
    const state = storeData?.state
      ? (storeData.state as unknown as TaskStore)
      : null;

    // State might be null/undefined if store is empty, that's okay
    if (state) {
      expect(state.tasks).toBeDefined();
      expect(state.tasks.length).toBe(0);
      expect(state.projects.length).toBeGreaterThan(0); // Should have at least default project
    }
  });

  test("should persist task metadata", async ({ page, taskListPanel }) => {
    // Create a task
    await taskListPanel.addTask("Task with Metadata");
    await taskListPanel.selectFirstTask();

    // Wait for task to be created
    await page.waitForTimeout(300);

    // Get task data before reload
    const storeDataBefore = await getTaskStoreState(page);
    const stateBefore = getTypedState(storeDataBefore);
    const taskBefore = stateBefore.tasks[0];

    // Reload page
    await page.reload();
    await waitForHydration(page);

    // Get task data after reload
    const storeDataAfter = await getTaskStoreState(page);
    const stateAfter = getTypedState(storeDataAfter);
    const taskAfter = stateAfter.tasks[0];

    // Verify metadata is preserved
    expect(taskAfter.id).toBe(taskBefore.id);
    expect(taskAfter.taskCode).toBe(taskBefore.taskCode);
    expect(taskAfter.title).toBe(taskBefore.title);
    expect(taskAfter.priority).toBe(taskBefore.priority);
    expect(taskAfter.taskType).toBe(taskBefore.taskType);
    expect(taskAfter.projectId).toBe(taskBefore.projectId);
    expect(taskAfter.createdAt).toBe(taskBefore.createdAt);
  });

  test("should persist notes in subtasks", async ({
    page,
    taskListPanel,
    taskDetailsPanel,
    subtaskDetailsPanel,
  }) => {
    // Create task and subtask
    await taskListPanel.addTask("Task with Notes");
    await taskListPanel.selectFirstTask();
    await taskDetailsPanel.addSubtask("Subtask with Notes");
    await taskDetailsPanel.selectFirstSubtask();

    // Add a note
    const noteContent = "This is a test note";
    await subtaskDetailsPanel.addNote(noteContent);

    // Wait for persistence
    await page.waitForTimeout(300);

    // Reload page
    await page.reload();
    await waitForHydration(page);

    // Navigate back to the subtask
    await taskListPanel.selectFirstTask();
    await taskDetailsPanel.selectFirstSubtask();

    // Wait for subtask details to load
    await page.waitForTimeout(300);

    // Verify note is restored by looking for note items
    const noteItem = page.locator('[data-testid="note-item"]', {
      hasText: noteContent,
    });
    await expect(noteItem).toBeVisible();

    // Verify in LocalStorage
    const storeData = await getTaskStoreState(page);
    const state = getTypedState(storeData);
    const subtask = state.subtasks[0];
    expect(subtask.notes).toBeDefined();
    expect(subtask.notes.length).toBe(1);
    expect(subtask.notes[0].content).toBe(noteContent);
  });
});
