import type { Page } from "@playwright/test";

/**
 * Check if WebSocket server is available
 * Returns true if connection can be established, false otherwise
 */
export async function checkWebSocketServer(url: string): Promise<boolean> {
  try {
    const ws = new WebSocket(url);

    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        ws.close();
        resolve(false);
      }, 5000);

      ws.onopen = () => {
        clearTimeout(timeout);
        ws.close();
        resolve(true);
      };

      ws.onerror = () => {
        clearTimeout(timeout);
        resolve(false);
      };
    });
  } catch {
    return false;
  }
}

/**
 * Wait for WebSocket connection to be established in the browser context
 */
export async function waitForWebSocketConnection(
  page: Page,
  timeout = 10000,
): Promise<boolean> {
  try {
    await page.waitForFunction(
      () => {
        const store = (window as any).__terminalStore?.getState?.();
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
 * Get WebSocket connection status from the terminal store
 */
export async function getWebSocketStatus(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    const store = (window as any).__terminalStore?.getState?.();
    return store?.connectionStatus ?? null;
  });
}

/**
 * Get all active terminal sessions
 */
export async function getActiveSessions(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const store = (window as any).__terminalStore?.getState?.();
    const terminals = store?.terminals;
    return terminals ? Array.from(terminals.keys()) : [];
  });
}

/**
 * Check if a specific terminal session exists
 */
export async function hasSession(
  page: Page,
  sessionId: string,
): Promise<boolean> {
  return page.evaluate((sid) => {
    const store = (window as any).__terminalStore?.getState?.();
    return store?.terminals?.has(sid) ?? false;
  }, sessionId);
}

/**
 * Wait for a terminal session to be created
 */
export async function waitForSessionCreated(
  page: Page,
  sessionId: string,
  timeout = 5000,
) {
  await page.waitForFunction(
    (sid) => {
      const store = (window as any).__terminalStore?.getState?.();
      return store?.terminals?.has(sid);
    },
    sessionId,
    { timeout },
  );
}

/**
 * Wait for a terminal session to be destroyed
 */
export async function waitForSessionDestroyed(
  page: Page,
  sessionId: string,
  timeout = 5000,
) {
  await page.waitForFunction(
    (sid) => {
      const store = (window as any).__terminalStore?.getState?.();
      return !store?.terminals?.has(sid);
    },
    sessionId,
    { timeout },
  );
}

/**
 * Get terminal output for a specific session
 */
export async function getTerminalOutput(
  page: Page,
  sessionId: string,
): Promise<string | null> {
  return page.evaluate((sid) => {
    const store = (window as any).__terminalStore?.getState?.();
    const terminal = store?.terminals?.get(sid);
    return terminal?.lastRenderedSnapshot ?? null;
  }, sessionId);
}
