import { expect, test } from "../fixtures/base-fixtures";
import { clearStorage } from "../helpers/storage";
import { waitForHydration } from "../helpers/waiters";

test.describe("Notes System", () => {
  test.beforeEach(async ({ page, taskListPanel, taskDetailsPanel }) => {
    // Navigate and clear storage
    await page.goto("/");
    await clearStorage(page);
    await page.reload();
    await waitForHydration(page);

    // Create and select a task with a subtask
    await taskListPanel.addTask("Task with Notes");
    await taskListPanel.selectFirstTask();
    await taskDetailsPanel.addSubtask("Subtask for Notes");
    await taskDetailsPanel.selectFirstSubtask();
  });

  test("should add a note to subtask", async ({
    page,
    subtaskDetailsPanel,
  }) => {
    const noteContent = "This is my first note";

    // Add note
    await subtaskDetailsPanel.addNote(noteContent);

    // Wait for note to appear
    await page.waitForTimeout(200);

    // Verify note is visible
    const noteItem = page.locator('[data-testid="note-item"]', {
      hasText: noteContent,
    });
    await expect(noteItem).toBeVisible();
  });

  test("should add multiple notes", async ({ page, subtaskDetailsPanel }) => {
    const notes = [
      "First note content",
      "Second note content",
      "Third note content",
    ];

    // Add multiple notes
    for (const note of notes) {
      await subtaskDetailsPanel.addNote(note);
      await page.waitForTimeout(100);
    }

    // Verify all notes are visible
    for (const note of notes) {
      const noteItem = page.locator('[data-testid="note-item"]', {
        hasText: note,
      });
      await expect(noteItem).toBeVisible();
    }

    // Verify note count
    const noteItems = await page.locator('[data-testid="note-item"]').count();
    expect(noteItems).toBe(notes.length);
  });

  test("should delete a note", async ({ page, subtaskDetailsPanel }) => {
    const noteContent = "Note to be deleted";

    // Add note
    await subtaskDetailsPanel.addNote(noteContent);
    await page.waitForTimeout(200);

    // Verify note exists
    const noteItem = page.locator('[data-testid="note-item"]', {
      hasText: noteContent,
    });
    await expect(noteItem).toBeVisible();

    // Set up dialog handler to accept the confirm
    page.on("dialog", (dialog) => dialog.accept());

    // Delete the note
    await subtaskDetailsPanel.deleteFirstNote();
    await page.waitForTimeout(200);

    // Verify note is deleted
    await expect(noteItem).not.toBeVisible();
  });

  test("should delete specific note from multiple notes", async ({
    page,
    subtaskDetailsPanel,
  }) => {
    // Add multiple notes
    await subtaskDetailsPanel.addNote("Note 1");
    await subtaskDetailsPanel.addNote("Note 2");
    await subtaskDetailsPanel.addNote("Note 3");
    await page.waitForTimeout(300);

    // Set up dialog handler to accept the confirm
    page.on("dialog", (dialog) => dialog.accept());

    // Delete the second note
    const secondNote = page.locator('[data-testid="note-item"]').nth(1);
    const deleteButton = secondNote.locator('[aria-label="Delete note"]');
    await deleteButton.click();
    await page.waitForTimeout(200);

    // Verify only Note 2 is deleted
    await expect(
      page.locator('[data-testid="note-item"]', { hasText: "Note 1" }),
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="note-item"]', { hasText: "Note 2" }),
    ).not.toBeVisible();
    await expect(
      page.locator('[data-testid="note-item"]', { hasText: "Note 3" }),
    ).toBeVisible();

    // Verify note count
    const noteItems = await page.locator('[data-testid="note-item"]').count();
    expect(noteItems).toBe(2);
  });

  test("should display note timestamps", async ({
    page,
    subtaskDetailsPanel,
  }) => {
    const noteContent = "Note with timestamp";

    // Add note
    await subtaskDetailsPanel.addNote(noteContent);
    await page.waitForTimeout(200);

    // Verify timestamp is displayed
    const noteItem = page.locator('[data-testid="note-item"]').first();

    // Look for timestamp indicators (could be relative time like "just now", "1 minute ago", etc.)
    // Or check for timestamp element
    const timestampElement = noteItem.locator(
      '[data-testid="note-timestamp"]',
    );
    await expect(timestampElement).toBeVisible();
  });

  test("should preserve notes when switching between subtasks", async ({
    page,
    taskDetailsPanel,
    subtaskDetailsPanel,
  }) => {
    // Add note to first subtask
    await subtaskDetailsPanel.addNote("Note for Subtask 1");
    await page.waitForTimeout(200);

    // Create and select second subtask
    await taskDetailsPanel.addSubtask("Second Subtask");
    await taskDetailsPanel.selectSubtask("Second Subtask");

    // Add note to second subtask
    await subtaskDetailsPanel.addNote("Note for Subtask 2");
    await page.waitForTimeout(200);

    // Switch back to first subtask
    await taskDetailsPanel.selectSubtask("Subtask for Notes");

    // Verify first subtask's note is still there
    await expect(
      page.locator('[data-testid="note-item"]', {
        hasText: "Note for Subtask 1",
      }),
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="note-item"]', {
        hasText: "Note for Subtask 2",
      }),
    ).not.toBeVisible();

    // Switch to second subtask
    await taskDetailsPanel.selectSubtask("Second Subtask");

    // Verify second subtask's note is there
    await expect(
      page.locator('[data-testid="note-item"]', {
        hasText: "Note for Subtask 2",
      }),
    ).toBeVisible();
    await expect(
      page.locator('[data-testid="note-item"]', {
        hasText: "Note for Subtask 1",
      }),
    ).not.toBeVisible();
  });

  test("should handle empty notes state", async ({ page }) => {
    // Verify no notes are displayed initially
    const noteItems = await page.locator('[data-testid="note-item"]').count();
    expect(noteItems).toBe(0);
  });

  test("should handle long note content", async ({
    page,
    subtaskDetailsPanel,
  }) => {
    const longNote =
      "This is a very long note that contains a lot of text to test how the UI handles long content. ".repeat(
        5,
      );

    // Add long note
    await subtaskDetailsPanel.addNote(longNote);
    await page.waitForTimeout(200);

    // Verify note is visible and contains the content
    const noteItem = page.locator('[data-testid="note-item"]').first();
    await expect(noteItem).toBeVisible();

    // Verify at least part of the content is visible
    await expect(noteItem).toContainText(
      "This is a very long note that contains",
    );
  });

  test("should preserve note order", async ({ page, subtaskDetailsPanel }) => {
    const notes = ["First", "Second", "Third", "Fourth"];

    // Add notes in order
    for (const note of notes) {
      await subtaskDetailsPanel.addNote(note);
      await page.waitForTimeout(100);
    }

    // Verify notes appear in order
    const noteItems = page.locator('[data-testid="note-item"]');

    for (let i = 0; i < notes.length; i++) {
      const noteItem = noteItems.nth(i);
      await expect(noteItem).toContainText(notes[i]);
    }
  });

  test("should handle rapid note additions", async ({
    page,
    subtaskDetailsPanel,
  }) => {
    // Rapidly add multiple notes
    const rapidNotes = ["Quick 1", "Quick 2", "Quick 3"];

    for (const note of rapidNotes) {
      await subtaskDetailsPanel.addNote(note);
      // Minimal wait to simulate rapid additions
      await page.waitForTimeout(50);
    }

    // Wait for all to settle
    await page.waitForTimeout(300);

    // Verify all notes are present
    for (const note of rapidNotes) {
      await expect(
        page.locator('[data-testid="note-item"]', { hasText: note }),
      ).toBeVisible();
    }

    const noteItems = await page.locator('[data-testid="note-item"]').count();
    expect(noteItems).toBe(rapidNotes.length);
  });
});
