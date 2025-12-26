import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Page Object for the Task List Panel (left panel)
 * Handles interactions with the task list, quick add form, and task selection
 */
export class TaskListPanel extends BasePage {
  // Locators for quick add form
  readonly quickAddTitleInput: Locator;
  readonly quickAddSubmitButton: Locator;

  // Locator for task cards container
  readonly taskCards: Locator;

  constructor(page: Page) {
    super(page);

    // Quick add form locators (will use data-testid after we add them)
    this.quickAddTitleInput = page.locator('[data-testid="quick-add-title"]');
    this.quickAddSubmitButton = page.locator(
      '[data-testid="quick-add-submit"]',
    );

    // Task cards locator
    this.taskCards = page.locator("[data-task-id]");
  }

  /**
   * Add a new task using the quick add form
   */
  async addTask(title: string) {
    await this.quickAddTitleInput.fill(title);
    await this.quickAddSubmitButton.click();

    // Wait for the new task to appear
    await this.page.waitForTimeout(200);
  }

  /**
   * Select a task by its title
   */
  async selectTask(title: string) {
    const task = await this.getTaskByTitle(title);
    await task.click();
    await this.page.waitForTimeout(100);
  }

  /**
   * Select a task by its index (0-based)
   */
  async selectTaskByIndex(index: number) {
    const task = this.taskCards.nth(index);
    await task.click();
    await this.page.waitForTimeout(100);
  }

  /**
   * Select the first task in the list
   */
  async selectFirstTask() {
    await this.selectTaskByIndex(0);
  }

  /**
   * Get a task card by its title
   */
  getTaskByTitle(title: string): Locator {
    return this.page.locator("[data-task-id]", { hasText: title }).first();
  }

  /**
   * Get a task card by its task ID
   */
  getTaskById(taskId: string): Locator {
    return this.page.locator(`[data-task-id="${taskId}"]`);
  }

  /**
   * Get the currently selected task
   */
  getSelectedTask(): Locator {
    return this.page.locator('[data-task-id][aria-selected="true"]');
  }

  /**
   * Get the total number of tasks
   */
  async getTaskCount(): Promise<number> {
    return this.taskCards.count();
  }

  /**
   * Get all task titles in order
   */
  async getAllTaskTitles(): Promise<string[]> {
    const count = await this.getTaskCount();
    const titles: string[] = [];

    for (let i = 0; i < count; i++) {
      const card = this.taskCards.nth(i);
      const text = await card.textContent();

      // Extract just the title (first line of text content)
      // This is a simple approach - may need refinement based on actual structure
      const title = text?.split("\n")[0]?.trim() || "";
      titles.push(title);
    }

    return titles;
  }

  /**
   * Get task ID of the first task
   */
  async getFirstTaskId(): Promise<string | null> {
    const firstTask = this.taskCards.first();
    return firstTask.getAttribute("data-task-id");
  }

  /**
   * Check if a task with the given title exists
   */
  async hasTask(title: string): Promise<boolean> {
    const task = this.getTaskByTitle(title);
    return task.count().then((count) => count > 0);
  }

  /**
   * Wait for a task with the given title to appear
   */
  async waitForTask(title: string, timeout = 5000) {
    await this.page.waitForSelector(`[data-task-id]:has-text("${title}")`, {
      timeout,
    });
  }

  /**
   * Wait for a specific task count
   */
  async waitForTaskCount(count: number, timeout = 5000) {
    await this.page.waitForFunction(
      (expectedCount) => {
        const cards = document.querySelectorAll("[data-task-id]");
        return cards.length === expectedCount;
      },
      count,
      { timeout },
    );
  }

  /**
   * Get the drag handle for a specific task
   */
  getDragHandle(taskTitle: string): Locator {
    const task = this.getTaskByTitle(taskTitle);
    return task.locator('[aria-label="Drag to reorder task"]');
  }

  /**
   * Get task card by position (0-based index)
   */
  getTaskByPosition(position: number): Locator {
    return this.taskCards.nth(position);
  }
}
