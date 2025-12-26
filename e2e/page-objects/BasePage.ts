import type { Page } from "@playwright/test";
import { clearStorage } from "../helpers/storage";
import { waitForHydration } from "../helpers/waiters";

/**
 * Base Page Object class
 * Provides common functionality shared across all page objects
 */
export class BasePage {
  constructor(public readonly page: Page) {}

  /**
   * Navigate to a URL and wait for the page to be fully loaded
   */
  async goto(path: string = "/") {
    await this.page.goto(path);
    await this.waitForPageReady();
  }

  /**
   * Wait for React hydration and Zustand rehydration
   */
  async waitForPageReady() {
    await waitForHydration(this.page);
  }

  /**
   * Clear all localStorage and sessionStorage
   */
  async clearStorage() {
    await clearStorage(this.page);
  }

  /**
   * Reload the current page and wait for it to be ready
   */
  async reload() {
    await this.page.reload();
    await this.waitForPageReady();
  }

  /**
   * Get the current URL
   */
  async getCurrentUrl(): Promise<string> {
    return this.page.url();
  }

  /**
   * Take a screenshot
   */
  async screenshot(name: string) {
    await this.page.screenshot({
      path: `test-results/screenshots/${name}.png`,
      fullPage: true,
    });
  }

  /**
   * Wait for a specific timeout (use sparingly, prefer explicit waits)
   */
  async wait(ms: number) {
    await this.page.waitForTimeout(ms);
  }
}
