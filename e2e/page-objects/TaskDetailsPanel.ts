import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Page Object for the Task Details Panel (middle panel)
 * Handles interactions with task details, subtask list, and subtask form
 */
export class TaskDetailsPanel extends BasePage {
  // Task header locators
  readonly taskTitleInput: Locator;
  readonly progressBar: Locator;
  readonly closeButton: Locator;

  // Subtask form locators
  readonly addSubtaskButton: Locator;
  readonly subtaskTitleInput: Locator;
  readonly subtaskDescriptionTextarea: Locator;
  readonly subtaskStatusSelect: Locator;
  readonly submitSubtaskButton: Locator;
  readonly cancelSubtaskButton: Locator;

  // Subtask list locators
  readonly subtaskItems: Locator;

  constructor(page: Page) {
    super(page);

    // Task header - title is displayed as h2, not editable
    this.taskTitleInput = page.locator('[data-testid="task-details-title"]');
    this.progressBar = page.locator('[role="progressbar"]').first();
    this.closeButton = page
      .locator("button", { hasText: "Close" })
      .or(page.locator('[aria-label="Close"]'));

    // Subtask form
    this.addSubtaskButton = page.locator('button:has-text("Add Subtask")');
    this.subtaskTitleInput = page.locator("#subtask-title");
    this.subtaskDescriptionTextarea = page.locator("#subtask-description");
    this.subtaskStatusSelect = page.locator('[id^="subtask-status"]');
    this.submitSubtaskButton = page.locator('[data-testid="submit-subtask"]');
    this.cancelSubtaskButton = page.locator('button:has-text("Cancel")');

    // Subtask items (will use data-testid after we add them)
    this.subtaskItems = page.locator('[data-testid="subtask-item"]');
  }

  /**
   * Add a new subtask
   */
  async addSubtask(
    title: string,
    description = "",
    status: string = "planned",
  ) {
    // Click "Add Subtask" button to open form
    await this.addSubtaskButton.click();

    // Fill in the form
    await this.subtaskTitleInput.fill(title);

    if (description) {
      await this.subtaskDescriptionTextarea.fill(description);
    }

    if (status !== "planned") {
      await this.subtaskStatusSelect.click();
      const displayText = status.replace("_", " ");
      await this.page
        .locator(`[role="option"]:has-text("${displayText}")`)
        .click();
    }

    // Submit the form
    await this.submitSubtaskButton.click();

    // Wait for subtask to be added
    await this.page.waitForTimeout(200);
  }

  /**
   * Select a subtask by title
   */
  async selectSubtask(title: string) {
    const subtask = await this.getSubtaskByTitle(title);
    await subtask.click();
    await this.page.waitForTimeout(100);
  }

  /**
   * Select the first subtask
   */
  async selectFirstSubtask() {
    const firstSubtask = this.subtaskItems.first();
    await firstSubtask.click();
    await this.page.waitForTimeout(100);
  }

  /**
   * Get a subtask by its title
   */
  getSubtaskByTitle(title: string): Locator {
    return this.page
      .locator('[data-testid="subtask-item"]', { hasText: title })
      .first();
  }

  /**
   * Get the total number of subtasks
   */
  async getSubtaskCount(): Promise<number> {
    return this.subtaskItems.count();
  }

  /**
   * Get all subtask titles in order
   */
  async getAllSubtaskTitles(): Promise<string[]> {
    const count = await this.getSubtaskCount();
    const titles: string[] = [];

    for (let i = 0; i < count; i++) {
      const item = this.subtaskItems.nth(i);
      const titleElement = item.locator('[data-testid="subtask-title"]');
      const title = await titleElement.textContent();
      titles.push(title?.trim() || "");
    }

    return titles;
  }

  /**
   * Get the task title text from the header
   */
  async getTaskTitle(): Promise<string> {
    const title = await this.taskTitleInput.textContent();
    return title?.trim() || "";
  }

  /**
   * Delete the currently selected task
   */
  async deleteTask() {
    // Look for delete/trash button (may need to be updated based on actual UI)
    const deleteButton = this.page
      .locator('[aria-label="Delete task"]')
      .or(this.page.locator('button:has-text("Delete")'));

    await deleteButton.click();

    // Confirm deletion if there's a dialog
    const confirmButton = this.page.locator(
      '[role="dialog"] button:has-text("Delete")',
    );
    const isVisible = await confirmButton.isVisible().catch(() => false);

    if (isVisible) {
      await confirmButton.click();
    }

    await this.page.waitForTimeout(200);
  }

  /**
   * Update task title
   */
  async updateTitle(newTitle: string) {
    await this.taskTitleInput.clear();
    await this.taskTitleInput.fill(newTitle);
  }

  /**
   * Get the progress percentage
   */
  async getProgress(): Promise<number> {
    const progressCount = await this.progressBar.count();
    if (progressCount === 0) {
      return 0;
    }

    const indicator = this.progressBar.locator(
      '[data-slot="progress-indicator"]',
    );
    const value = await indicator.getAttribute("data-value");
    const parsed = value ? Number(value) : 0;

    return Number.isNaN(parsed) ? 0 : parsed;
  }

  /**
   * Check if a subtask with the given title exists
   */
  async hasSubtask(title: string): Promise<boolean> {
    const subtask = this.getSubtaskByTitle(title);
    return subtask.count().then((count) => count > 0);
  }

  /**
   * Wait for a specific subtask count
   */
  async waitForSubtaskCount(count: number, timeout = 5000) {
    await this.page.waitForFunction(
      (expectedCount) => {
        const items = document.querySelectorAll('[data-testid="subtask-item"]');
        return items.length === expectedCount;
      },
      count,
      { timeout },
    );
  }

  /**
   * Get subtask by position (0-based index)
   */
  getSubtaskByPosition(position: number): Locator {
    return this.subtaskItems.nth(position);
  }
}
