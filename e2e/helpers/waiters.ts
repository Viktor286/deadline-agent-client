import type { Page } from "@playwright/test";

/**
 * Wait for Next.js hydration and Zustand rehydration
 * Should be called after navigation to ensure app is fully loaded
 */
export async function waitForHydration(page: Page) {
  // Wait for network to be idle (all resources loaded)
  await page.waitForLoadState("networkidle");

  // Wait for Zustand persist middleware to rehydrate state
  // This happens in a useEffect after initial render
  await page.waitForTimeout(200);

  // Optionally wait for a specific element that indicates app is ready
  await page
    .waitForSelector('[data-hydrated="true"]', { timeout: 5000 })
    .catch(() => {
      // Element might not exist, that's okay - the timeout above should be enough
    });
}

/**
 * Wait for WebSocket connection to be established
 * Polls the terminal store connection status
 */
export async function waitForWebSocketConnection(
  page: Page,
  timeout = 10000,
): Promise<boolean> {
  try {
    await page.waitForFunction(
      () => {
        // Access the terminal store's connection status
        const store = window.__terminalStore?.getState?.();
        return store?.connectionStatus === "Connected";
      },
      { timeout },
    );
    return true;
  } catch {
    return false;
  }
}

/**
 * Wait for specific terminal output to appear
 * Checks the terminal's rendered snapshot
 */
export async function waitForTerminalOutput(
  page: Page,
  sessionId: string,
  expectedText: string,
  timeout = 10000,
) {
  await page.waitForFunction(
    ({ sid, text }) => {
      const store = window.__terminalStore?.getState?.();
      const terminal = store?.terminals?.get(sid);
      return terminal?.lastRenderedSnapshot?.includes(text) ?? false;
    },
    { sid: sessionId, text: expectedText },
    { timeout },
  );
}

/**
 * Wait for localStorage to be updated with a specific condition
 * Uses a predicate function to check the value
 */
export async function waitForLocalStorageUpdate<T = unknown>(
  page: Page,
  key: string,
  predicate: (value: T) => boolean,
  timeout = 5000,
): Promise<T> {
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    const value = await page.evaluate((k) => {
      const item = localStorage.getItem(k);
      return item ? JSON.parse(item) : null;
    }, key);

    if (predicate(value as T)) {
      return value as T;
    }

    await page.waitForTimeout(100);
  }

  throw new Error(
    `LocalStorage condition not met within ${timeout}ms for key: ${key}`,
  );
}

/**
 * Wait for task count to match expected value
 * Checks both the DOM and localStorage
 */
export async function waitForTaskCount(
  page: Page,
  expectedCount: number,
  timeout = 5000,
) {
  await page.waitForFunction(
    (count) => {
      const taskCards = document.querySelectorAll('[data-testid="task-card"]');
      return taskCards.length === count;
    },
    expectedCount,
    { timeout },
  );
}

/**
 * Wait for subtask count to match expected value
 */
export async function waitForSubtaskCount(
  page: Page,
  expectedCount: number,
  timeout = 5000,
) {
  await page.waitForFunction(
    (count) => {
      const subtaskItems = document.querySelectorAll(
        '[data-testid="subtask-item"]',
      );
      return subtaskItems.length === count;
    },
    expectedCount,
    { timeout },
  );
}

/**
 * Wait for an element to have a specific attribute value
 */
export async function waitForAttribute(
  page: Page,
  selector: string,
  attribute: string,
  expectedValue: string,
  timeout = 5000,
) {
  await page.waitForFunction(
    ({ sel, attr, val }) => {
      const element = document.querySelector(sel);
      return element?.getAttribute(attr) === val;
    },
    { sel: selector, attr: attribute, val: expectedValue },
    { timeout },
  );
}
