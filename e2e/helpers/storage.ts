import type { Page } from "@playwright/test";

/**
 * LocalStorage key used by Zustand persist middleware
 */
const STORAGE_KEY = "task-management-storage";

/**
 * Set task store state in LocalStorage
 * Useful for setting up test data before navigation
 */
export async function setTaskStoreState(
  page: Page,
  state: Record<string, unknown>,
) {
  await page.evaluate(
    ({ key, data }) => {
      const existing = localStorage.getItem(key);
      const parsed = existing ? JSON.parse(existing) : {};
      localStorage.setItem(
        key,
        JSON.stringify({
          ...parsed,
          state: { ...parsed.state, ...data },
        }),
      );
    },
    { key: STORAGE_KEY, data: state },
  );
}

/**
 * Get task store state from LocalStorage
 * Returns the entire persisted state object
 */
export async function getTaskStoreState(page: Page): Promise<{
  state: Record<string, unknown>;
  version: number;
} | null> {
  return page.evaluate((key) => {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : null;
  }, STORAGE_KEY);
}

/**
 * Clear all localStorage
 * Should be called in beforeEach hooks to ensure test isolation
 */
export async function clearStorage(page: Page) {
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
}

/**
 * Clear only the task store from localStorage
 * Useful when you want to preserve other localStorage data
 */
export async function clearTaskStore(page: Page) {
  await page.evaluate((key) => {
    localStorage.removeItem(key);
  }, STORAGE_KEY);
}

/**
 * Check if localStorage has task store data
 */
export async function hasTaskStoreData(page: Page): Promise<boolean> {
  return page.evaluate((key) => {
    return localStorage.getItem(key) !== null;
  }, STORAGE_KEY);
}
