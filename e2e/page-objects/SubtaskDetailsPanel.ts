import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/**
 * Page Object for the Subtask Details Panel (right panel)
 * Handles interactions with subtask details, notes, status, and terminal
 */
export class SubtaskDetailsPanel extends BasePage {
  // Subtask details locators
  readonly titleInput: Locator;
  readonly descriptionTextarea: Locator;
  readonly statusSelect: Locator;
  readonly deleteButton: Locator;

  // Notes locators
  readonly notesSection: Locator;
  readonly notesList: Locator;
  readonly noteInput: Locator;
  readonly addNoteButton: Locator;

  // Terminal locators
  readonly terminalContainer: Locator;
  readonly createTerminalButton: Locator;

  constructor(page: Page) {
    super(page);

    // Subtask details
    this.titleInput = page.locator("#subtask-edit-title");
    this.descriptionTextarea = page.locator("#subtask-description");
    this.statusSelect = page
      .locator('[id^="status-select"]')
      .or(page.locator('button[role="combobox"]').first());
    this.deleteButton = page.locator('[aria-label="Delete subtask"]');

    // Notes (will be refined after reviewing SubtaskNotes component)
    this.notesSection = page
      .locator('[data-testid="subtask-notes"]')
      .or(page.locator("text=Notes").locator(".."));
    this.notesList = page
      .locator('[data-testid="notes-list"]')
      .or(page.locator('[data-testid="subtask-notes"]'));
    this.noteInput = page
      .locator("#note-input")
      .or(page.locator('textarea[placeholder*="note" i]'));
    this.addNoteButton = page.locator('button:has-text("Add Note")');

    // Terminal
    this.terminalContainer = page
      .locator('[data-testid="terminal-container"]:visible')
      .first();
    this.createTerminalButton = this.terminalContainer
      .locator('button.btn-create:has-text("Create Session")')
      .first();
  }

  /**
   * Update subtask title
   */
  async updateTitle(newTitle: string) {
    await this.titleInput.clear();
    await this.titleInput.fill(newTitle);
    await this.titleInput.blur();
    await this.page.waitForTimeout(100);
  }

  /**
   * Update subtask description
   */
  async updateDescription(newDescription: string) {
    await this.descriptionTextarea.clear();
    await this.descriptionTextarea.fill(newDescription);
    await this.descriptionTextarea.blur();
    await this.page.waitForTimeout(100);
  }

  /**
   * Change subtask status
   */
  async changeStatus(status: string) {
    // Convert value to display text (e.g., 'in_progress' → 'in progress')
    const displayText = status.replace("_", " ");

    // Click the select trigger to open the dropdown
    const selectTrigger = this.page
      .locator("#subtask-details-panel")
      .locator("#subtask-status");
    await selectTrigger.click();

    // Wait for dropdown to appear
    await this.page.waitForSelector('[role="option"]', { state: "visible" });

    // Click the option by visible text
    const option = this.page
      .locator(`[role="option"]:has-text("${displayText}")`)
      .first();
    await option.click();

    // Wait for dropdown to close (indicates selection completed)
    await this.page
      .waitForSelector('[role="option"]', { state: "hidden", timeout: 2000 })
      .catch(() => {});

    // Wait for the DOM to update
    await this.page.waitForTimeout(500);

    // Verify the status actually changed by checking the select trigger text
    const newValue = await selectTrigger.textContent();
    if (!newValue?.includes(displayText)) {
      console.warn(
        `⚠️ Status may not have changed. Expected: ${displayText}, Got: ${newValue}`,
      );
    }
  }

  /**
   * Delete the current subtask
   */
  async deleteSubtask() {
    await this.deleteButton.click();

    // Handle confirmation dialog if present
    const isConfirmDialog = await this.page.locator("role=dialog").count();

    if (isConfirmDialog > 0) {
      const confirmButton = this.page.locator(
        'role=dialog >> button:has-text("Delete")',
      );
      await confirmButton.click();
    } else {
      // Browser's native confirm dialog - auto-accepted in Playwright
    }

    await this.page.waitForTimeout(200);
  }

  /**
   * Add a note to the subtask
   */
  async addNote(noteText: string) {
    await this.noteInput.fill(noteText);
    await this.addNoteButton.click();
    await this.page.waitForTimeout(100);
  }

  /**
   * Delete a note by its content
   */
  async deleteNote(noteContent: string) {
    const note = this.getNoteByContent(noteContent);
    const deleteButton = note
      .locator('[aria-label="Delete note"]')
      .or(note.locator('button:has-text("Delete")'));
    await deleteButton.click();
    await this.page.waitForTimeout(100);
  }

  /**
   * Delete the first note in the list
   */
  async deleteFirstNote() {
    const firstNote = this.page.locator('[data-testid="note-item"]').first();
    const deleteButton = firstNote.locator('[aria-label="Delete note"]');
    await deleteButton.click();
    await this.page.waitForTimeout(100);
  }

  /**
   * Get a note element by its content
   */
  getNoteByContent(content: string): Locator {
    return this.page.locator(`text=${content}`).locator("..");
  }

  /**
   * Get the number of notes
   */
  async getNoteCount(): Promise<number> {
    const notes = this.page.locator('[data-testid="note-item"]');
    return notes.count();
  }

  /**
   * Create a terminal session
   */
  async createTerminalSession(command = "bash") {
    const isTerminalVisible = await this.terminalContainer
      .isVisible()
      .catch(() => false);

    if (!isTerminalVisible) {
      await this.createTerminalButton.click();
    }

    // If command is specified and there's a command input
    const commandInput = this.terminalContainer.locator(
      'input[placeholder*="command" i]',
    );
    const hasCommandInput = await commandInput.isVisible().catch(() => false);

    if (hasCommandInput) {
      await commandInput.fill(command);
      await commandInput.press("Enter");
    }

    await this.terminalContainer
      .locator(".terminal-wrapper .xterm")
      .first()
      .waitFor({ state: "visible", timeout: 10000 })
      .catch(() => {});
  }

  /**
   * Send a command to the terminal
   */
  async sendTerminalCommand(command: string) {
    await this.terminal.sendCommand(command);
  }

  /**
   * Aliases for compatibility with tests
   */
  get subtaskTitleInput() {
    return this.titleInput;
  }

  /**
   * Get the terminal component for more detailed interactions
   */
  get terminal() {
    return {
      container: this.terminalContainer,

      /**
       * Send a command to the terminal
       */
      sendCommand: async (command: string) => {
        const terminalCount = await this.terminalContainer
          .locator(".terminal-wrapper")
          .count();
        if (terminalCount === 0) {
          await this.createTerminalSession();
        }

        const terminalInput = this.terminalContainer
          .locator(".xterm")
          .locator('textarea[aria-label="Terminal input"]')
          .first();
        const hasTerminalInput = await terminalInput
          .isVisible()
          .catch(() => false);

        if (hasTerminalInput) {
          await terminalInput.fill(command);
          await terminalInput.press("Enter");
        } else {
          const promptInput = this.terminalContainer
            .locator("#prompt-input")
            .first();
          await promptInput.fill(command);
          await this.terminalContainer
            .locator("#send-enter-btn")
            .first()
            .click();
        }
        await this.page.waitForTimeout(200);
      },

      /**
       * Wait for specific output to appear in the terminal
       */
      waitForOutput: async (text: string, timeout = 5000) => {
        await this.page.waitForFunction(
          (searchText) => {
            const terminal =
              document.querySelector('[data-testid="terminal-container"]') ||
              document.querySelector(".xterm");
            return terminal?.textContent?.includes(searchText) ?? false;
          },
          text,
          { timeout },
        );
      },

      /**
       * Get visible terminal text
       */
      getVisibleText: async (): Promise<string> => {
        const xtermElement = this.terminalContainer
          .locator(".xterm")
          .or(
            this.terminalContainer.locator('[data-testid="terminal-output"]'),
          );

        return (await xtermElement.textContent()) || "";
      },

      /**
       * Wait for terminal prompt to appear
       */
      waitForPrompt: async (timeout = 5000) => {
        await this.page.waitForFunction(
          () => {
            const terminal = document.querySelector(".xterm");
            return (
              terminal?.textContent?.includes("$") ||
              terminal?.textContent?.includes(">") ||
              terminal?.textContent?.includes("#")
            );
          },
          { timeout },
        );
      },

      /**
       * Get session ID (if available in DOM)
       */
      getSessionId: async (): Promise<string | null> => {
        return this.terminalContainer.getAttribute("data-session-id");
      },
    };
  }
}
