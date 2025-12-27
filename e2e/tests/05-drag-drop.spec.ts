import type { Subtask, Task, TaskStore } from "@/store/types";
import { expect, test } from "../fixtures/base-fixtures";
import { dragAndDrop } from "../helpers/drag-drop";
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

test.describe("Drag and Drop", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await clearStorage(page);
    await page.reload();
    await waitForHydration(page);
  });

  test("should reorder tasks via drag and drop", async ({
    page,
    taskListPanel,
  }) => {
    // Create multiple tasks
    await taskListPanel.addTask("Task A");
    await taskListPanel.addTask("Task B");
    await taskListPanel.addTask("Task C");

    await page.waitForTimeout(300);

    // Get initial order (new tasks appear at the top, so reversed)
    const tasksBefore = await taskListPanel.getAllTaskTitles();
    expect(tasksBefore).toEqual(["Task C", "Task B", "Task A"]);

    // Drag Task A to the position of Task C (move up)
    const taskA = taskListPanel.getTaskByTitle("Task A");
    const taskC = taskListPanel.getTaskByTitle("Task C");

    await dragAndDrop(page, taskA, taskC);

    // Wait for reorder to complete
    await page.waitForTimeout(300);

    // Verify new order in UI
    const tasksAfter = await taskListPanel.getAllTaskTitles();
    expect(tasksAfter).toEqual(["Task A", "Task C", "Task B"]);
  });

  test("should reorder tasks upward", async ({ page, taskListPanel }) => {
    // Create multiple tasks
    await taskListPanel.addTask("First");
    await taskListPanel.addTask("Second");
    await taskListPanel.addTask("Third");

    await page.waitForTimeout(300);

    // Initial order: newest first [Third, Second, First]
    // Drag First to the position of Third (move up to top)
    const taskFirst = taskListPanel.getTaskByTitle("First");
    const taskThird = taskListPanel.getTaskByTitle("Third");

    await dragAndDrop(page, taskFirst, taskThird);

    // Wait for reorder to complete
    await page.waitForTimeout(300);

    // Verify new order
    const tasksAfter = await taskListPanel.getAllTaskTitles();
    expect(tasksAfter).toEqual(["First", "Third", "Second"]);
  });

  test("should persist task order after reload", async ({
    page,
    taskListPanel,
  }) => {
    // Create tasks
    await taskListPanel.addTask("Alpha");
    await taskListPanel.addTask("Beta");
    await taskListPanel.addTask("Gamma");

    await page.waitForTimeout(300);

    // Initial order: newest first [Gamma, Beta, Alpha]
    // Reorder: move Alpha to first position
    const taskAlpha = taskListPanel.getTaskByTitle("Alpha");
    const taskGamma = taskListPanel.getTaskByTitle("Gamma");

    await dragAndDrop(page, taskAlpha, taskGamma);
    await page.waitForTimeout(300);

    // Verify order in LocalStorage
    const storeDataBefore = await getTaskStoreState(page);
    const stateBefore = getTypedState(storeDataBefore);
    const positionsBefore = stateBefore.tasks.map((t: Task) => ({
      title: t.title,
      position: t.position,
    }));

    // Reload page
    await page.reload();
    await waitForHydration(page);

    // Verify order is preserved in UI
    const tasksAfter = await taskListPanel.getAllTaskTitles();
    expect(tasksAfter).toEqual(["Alpha", "Gamma", "Beta"]);

    // Verify order is preserved in LocalStorage
    const storeDataAfter = await getTaskStoreState(page);
    const stateAfter = getTypedState(storeDataAfter);
    const positionsAfter = stateAfter.tasks.map((t: Task) => ({
      title: t.title,
      position: t.position,
    }));

    expect(positionsAfter).toEqual(positionsBefore);
  });

  test("should reorder subtasks via drag and drop", async ({
    page,
    taskListPanel,
    taskDetailsPanel,
  }) => {
    // Create a task with multiple subtasks
    await taskListPanel.addTask("Parent Task");
    await taskListPanel.selectFirstTask();

    await taskDetailsPanel.addSubtask("Subtask 1");
    await taskDetailsPanel.addSubtask("Subtask 2");
    await taskDetailsPanel.addSubtask("Subtask 3");

    await page.waitForTimeout(300);

    // Get initial order (new subtasks appear at top, so reversed)
    const subtasksBefore = await taskDetailsPanel.getAllSubtaskTitles();
    expect(subtasksBefore).toEqual(["Subtask 3", "Subtask 2", "Subtask 1"]);

    // Drag Subtask 1 to position above Subtask 3 (move to top)
    const subtask1 = taskDetailsPanel.getSubtaskByTitle("Subtask 1");
    const subtask3 = taskDetailsPanel.getSubtaskByTitle("Subtask 3");

    const handle1 = subtask1.locator('[aria-label*="Drag to reorder"]');
    const handle3 = subtask3.locator('[aria-label*="Drag to reorder"]');

    await handle1.scrollIntoViewIfNeeded();
    await handle3.scrollIntoViewIfNeeded();

    const box1 = await handle1.boundingBox();
    const box3 = await handle3.boundingBox();

    if (!box1 || !box3) {
      throw new Error("Could not get bounding boxes");
    }

    // Perform drag with increased waits for @dnd-kit
    await page.mouse.move(box1.x + box1.width / 2, box1.y + box1.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(200);
    await page.mouse.move(box3.x + box3.width / 2, box3.y + 5, { steps: 20 });
    await page.waitForTimeout(200);
    await page.mouse.up();
    await page.waitForTimeout(500);

    // Verify new order
    const subtasksAfter = await taskDetailsPanel.getAllSubtaskTitles();
    expect(subtasksAfter).toEqual(["Subtask 1", "Subtask 3", "Subtask 2"]);
  });

  test("should persist subtask order after reload", async ({
    page,
    taskListPanel,
    taskDetailsPanel,
  }) => {
    // Create task with subtasks
    await taskListPanel.addTask("Task with Subtasks");
    await taskListPanel.selectFirstTask();

    await taskDetailsPanel.addSubtask("Sub A");
    await taskDetailsPanel.addSubtask("Sub B");
    await taskDetailsPanel.addSubtask("Sub C");

    await page.waitForTimeout(300);

    // Initial order: newest first [Sub C, Sub B, Sub A]
    // Reorder: move Sub A to first position
    const subA = taskDetailsPanel.getSubtaskByTitle("Sub A");
    const subC = taskDetailsPanel.getSubtaskByTitle("Sub C");

    // Use manual drag approach for subtasks
    const handleA = subA.locator('[aria-label*="Drag to reorder"]');
    const handleC = subC.locator('[aria-label*="Drag to reorder"]');

    await handleA.scrollIntoViewIfNeeded();
    await handleC.scrollIntoViewIfNeeded();

    const boxA = await handleA.boundingBox();
    const boxC = await handleC.boundingBox();

    if (!boxA || !boxC) {
      throw new Error("Could not get bounding boxes");
    }

    await page.mouse.move(boxA.x + boxA.width / 2, boxA.y + boxA.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(200);
    await page.mouse.move(boxC.x + boxC.width / 2, boxC.y + 5, { steps: 20 });
    await page.waitForTimeout(200);
    await page.mouse.up();
    await page.waitForTimeout(500);

    // Get state before reload
    const storeDataBefore = await getTaskStoreState(page);
    const stateBefore = getTypedState(storeDataBefore);
    const subtasksBefore = stateBefore.subtasks.map((s: Subtask) => ({
      title: s.title,
      position: s.position,
    }));

    // Reload page
    await page.reload();
    await waitForHydration(page);

    // Select task again
    await taskListPanel.selectFirstTask();

    // Verify order is preserved
    const subtasksAfter = await taskDetailsPanel.getAllSubtaskTitles();
    expect(subtasksAfter).toEqual(["Sub A", "Sub C", "Sub B"]);

    // Verify in LocalStorage
    const storeDataAfter = await getTaskStoreState(page);
    const stateAfter = getTypedState(storeDataAfter);
    const subtasksAfterState = stateAfter.subtasks.map((s: Subtask) => ({
      title: s.title,
      position: s.position,
    }));

    expect(subtasksAfterState).toEqual(subtasksBefore);
  });

  test("should handle multiple drag operations in sequence", async ({
    page,
    taskListPanel,
  }) => {
    // NOTE: Using 3 tasks instead of 4 to avoid viewport scrolling issues.
    // When 4 tasks are created, the first and last tasks are too far apart
    // (711px in testing), requiring scrolling during drag which breaks the
    // @dnd-kit drag operation. With 3 tasks, all elements remain visible
    // in the viewport simultaneously, allowing reliable drag testing.
    await taskListPanel.addTask("First");
    await taskListPanel.addTask("Second");
    await taskListPanel.addTask("Third");

    await page.waitForTimeout(300);

    // Get initial order (newest first)
    const tasksBefore = await taskListPanel.getAllTaskTitles();
    expect(tasksBefore).toEqual(["Third", "Second", "First"]);

    // FIRST DRAG: Move First to position above Third (move to top)
    const taskFirst = taskListPanel.getTaskByTitle("First");
    const taskThird = taskListPanel.getTaskByTitle("Third");

    const handleFirst = taskFirst.locator('[aria-label*="Drag to reorder"]');
    const handleThird = taskThird.locator('[aria-label*="Drag to reorder"]');

    await handleFirst.scrollIntoViewIfNeeded();
    await handleThird.scrollIntoViewIfNeeded();

    const box1 = await handleFirst.boundingBox();
    const box3 = await handleThird.boundingBox();

    if (!box1 || !box3) {
      throw new Error("Could not get bounding boxes for first drag");
    }

    // Perform first drag
    await page.mouse.move(box1.x + box1.width / 2, box1.y + box1.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(200);
    await page.mouse.move(box3.x + box3.width / 2, box3.y + 5, { steps: 20 });
    await page.waitForTimeout(200);
    await page.mouse.up();
    await page.waitForTimeout(500);

    // Verify first reorder
    let tasksAfter = await taskListPanel.getAllTaskTitles();
    expect(tasksAfter).toEqual(["First", "Third", "Second"]);

    // SECOND DRAG: Move Second to position above Third
    const taskSecond = taskListPanel.getTaskByTitle("Second");
    const taskThird2 = taskListPanel.getTaskByTitle("Third");

    const handleSecond = taskSecond.locator('[aria-label*="Drag to reorder"]');
    const handleThird2 = taskThird2.locator('[aria-label*="Drag to reorder"]');

    await handleSecond.scrollIntoViewIfNeeded();
    await handleThird2.scrollIntoViewIfNeeded();

    const box2 = await handleSecond.boundingBox();
    const box3_2 = await handleThird2.boundingBox();

    if (!box2 || !box3_2) {
      throw new Error("Could not get bounding boxes for second drag");
    }

    // Perform second drag
    await page.mouse.move(box2.x + box2.width / 2, box2.y + box2.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(200);
    await page.mouse.move(box3_2.x + box3_2.width / 2, box3_2.y + 5, {
      steps: 20,
    });
    await page.waitForTimeout(200);
    await page.mouse.up();
    await page.waitForTimeout(500);

    // Verify final order
    tasksAfter = await taskListPanel.getAllTaskTitles();
    expect(tasksAfter).toEqual(["First", "Second", "Third"]);
  });

  test("should maintain drag handle visibility", async ({ taskListPanel }) => {
    // Create a task
    await taskListPanel.addTask("Draggable Task");

    // Find the task card
    const taskCard = taskListPanel.getTaskByTitle("Draggable Task");

    // Look for drag handle (should have aria-label or data-testid)
    const dragHandle = taskCard.locator('[aria-label*="Drag"]').first();

    // Verify drag handle is visible
    await expect(dragHandle).toBeVisible();
  });

  test("should not break task selection during drag", async ({
    page,
    taskListPanel,
    taskDetailsPanel,
  }) => {
    // Create tasks
    await taskListPanel.addTask("Task X");
    await taskListPanel.addTask("Task Y");
    await taskListPanel.addTask("Task Z");

    // Select Task Y
    await taskListPanel.selectTask("Task Y");

    // Verify it's selected
    let titleValue = await taskDetailsPanel.getTaskTitle();
    expect(titleValue).toBe("Task Y");

    // Drag Task X to position of Task Z
    await dragAndDrop(
      page,
      taskListPanel.getTaskByTitle("Task X"),
      taskListPanel.getTaskByTitle("Task Z"),
    );
    await page.waitForTimeout(300);

    // Verify Task Y is still selected
    titleValue = await taskDetailsPanel.getTaskTitle();
    expect(titleValue).toBe("Task Y");
  });

  test("should handle drag with single task gracefully", async ({
    page,
    taskListPanel,
  }) => {
    // Create only one task
    await taskListPanel.addTask("Solo Task");

    await page.waitForTimeout(200);

    // Attempt to drag (should not cause errors)
    const task = taskListPanel.getTaskByTitle("Solo Task");
    const boundingBox = await task.boundingBox();

    if (boundingBox) {
      await page.mouse.move(
        boundingBox.x + boundingBox.width / 2,
        boundingBox.y + boundingBox.height / 2,
      );
      await page.mouse.down();
      await page.waitForTimeout(100);
      await page.mouse.move(
        boundingBox.x + boundingBox.width / 2,
        boundingBox.y + boundingBox.height / 2 + 50,
      );
      await page.mouse.up();
    }

    await page.waitForTimeout(200);

    // Verify task is still there
    await expect(task).toBeVisible();
  });

  test("should preserve position values correctly", async ({
    page,
    taskListPanel,
  }) => {
    // Create tasks
    await taskListPanel.addTask("P1");
    await taskListPanel.addTask("P2");
    await taskListPanel.addTask("P3");

    await page.waitForTimeout(300);

    // Get initial positions
    const storeDataBefore = await getTaskStoreState(page);
    const stateBefore = getTypedState(storeDataBefore);
    const initialPositions = stateBefore.tasks.map((t: Task) => t.position);

    // All positions should be numbers
    expect(initialPositions.every((p: number) => typeof p === "number")).toBe(
      true,
    );

    // Initial order: newest first [P3, P2, P1]
    // Perform drag: Move P1 to position of P3 (move to top)
    await dragAndDrop(
      page,
      taskListPanel.getTaskByTitle("P1"),
      taskListPanel.getTaskByTitle("P3"),
    );
    await page.waitForTimeout(300);

    // Get positions after drag
    const storeDataAfter = await getTaskStoreState(page);
    const stateAfter = getTypedState(storeDataAfter);
    const finalPositions = stateAfter.tasks.map((t: Task) => t.position);

    // All positions should still be numbers
    expect(finalPositions.every((p: number) => typeof p === "number")).toBe(
      true,
    );

    // Positions should be different after reorder
    expect(finalPositions).not.toEqual(initialPositions);
  });
});
