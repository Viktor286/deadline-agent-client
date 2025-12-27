import { expect, test } from "../fixtures/base-fixtures";
import { clearStorage, setTaskStoreState } from "../helpers/storage";
import { waitForHydration, waitForTerminalOutput } from "../helpers/waiters";
import {
  checkWebSocketServer,
  getTerminalOutput,
  getWebSocketStatus,
  waitForSessionCreated,
  waitForSessionDestroyed,
  waitForWebSocketConnection,
} from "../helpers/websocket";
import { TERMINAL_SERVER_CONFIG } from "@/config/server";

test.describe("Terminal Sessions", () => {
  test.describe.configure({ mode: "serial" });
  let wsAvailable = false;
  const wsUrl = TERMINAL_SERVER_CONFIG.url;

  test.beforeAll(async ({ browser }) => {
    // Check if WebSocket server is available
    const page = await browser.newPage();
    wsAvailable = await checkWebSocketServer(page, wsUrl, 5000);

    if (!wsAvailable) {
      console.log(
        "⚠️  WebSocket server not available - terminal tests will be skipped",
      );
      console.log("   Start the WebSocket server to run these tests");
    }

    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    // Skip if WebSocket server is not available
    test.skip(!wsAvailable, "WebSocket server not available");

    await page.goto("/", {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await clearStorage(page);

    const now = Date.now();
    const projectId = "terminal-project-1";
    const taskId = "terminal-task-1";
    const subtaskId = "terminal-subtask-1";

    await setTaskStoreState(page, {
      projects: [
        {
          id: projectId,
          name: "Terminal Project",
          description: "Project for terminal tests",
          color: "hsl(var(--chart-1))",
          createdAt: now,
        },
      ],
      tasks: [
        {
          id: taskId,
          taskCode: "T001",
          nodeLabel: "M4",
          title: "Terminal Task",
          priority: "high",
          taskType: "Feature",
          scope: "Terminal Tests",
          projectId,
          position: 1000,
          startedAt: now,
          difficulty: 5,
          createdAt: now,
          updatedAt: now,
        },
      ],
      subtasks: [
        {
          id: subtaskId,
          taskId,
          title: "Subtask with Terminal",
          description: "",
          status: "planned",
          notes: [],
          startedAt: now,
          position: 1000,
          createdAt: now,
          updatedAt: now,
        },
      ],
      taskCodeCounter: 2,
      selectedProjectId: projectId,
      selectedTaskId: taskId,
      selectedSubtaskIdByTask: {
        [taskId]: subtaskId,
      },
    });

    await page.reload({ waitUntil: "domcontentloaded" });
    await waitForHydration(page);
    await page.waitForSelector('[data-testid="terminal-container"]:visible', {
      timeout: 5000,
    });

    const connected = await waitForWebSocketConnection(page, 5000);
    expect(connected).toBe(true);
  });

  test.afterEach(async ({ page }) => {
    if (!wsAvailable) return;
    await page.evaluate(() => {
      const store = window.__terminalStore?.getState?.();
      if (!store?.sendMessage) return;
      const sessionIds = Array.from(store.terminals?.keys() || []);
      sessionIds.forEach((sessionId) => {
        store.sendMessage({ type: "destroy_session", sessionId });
      });
    });
  });

  test("should verify WebSocket connection is established", async ({
    page,
  }) => {
    const status = await getWebSocketStatus(page);
    expect(status).toBe("Connected");
  });

  test("should create terminal session for subtask", async ({
    page,
    subtaskDetailsPanel,
  }) => {
    // Get the session ID (should be generated based on subtask ID)
    const sessionId = await page.evaluate(() => {
      const store = window.__terminalStore?.getState?.();
      return Array.from(store?.terminals?.keys() || [])[0];
    });

    // Create terminal session
    await subtaskDetailsPanel.createTerminalSession();

    // Wait for session to be created
    if (sessionId) {
      await waitForSessionCreated(page, sessionId, 5000);
    }

    // Verify terminal container is visible
    const terminal = page.locator('[data-testid="terminal-container"]:visible');
    await expect(terminal).toBeVisible();
  });

  test("should send command and receive output", async ({
    page,
    subtaskDetailsPanel,
  }) => {
    // Create terminal session
    await subtaskDetailsPanel.createTerminalSession();
    await page.waitForTimeout(500);

    // Get session ID
    const sessionId = await page.evaluate(() => {
      const store = window.__terminalStore?.getState?.();
      const sessions = Array.from(store?.terminals?.keys() || []);
      return sessions[0];
    });

    expect(sessionId).toBeDefined();

    // Send a simple command
    await subtaskDetailsPanel.sendTerminalCommand("echo 'Hello Terminal'");

    // Wait for output
    await waitForTerminalOutput(page, sessionId, "Hello Terminal", 5000);

    // Verify output is visible
    const output = await getTerminalOutput(page, sessionId);
    expect(output).toContain("Hello Terminal");
  });

  test("should persist terminal session when switching subtasks", async ({
    page,
    taskDetailsPanel,
    subtaskDetailsPanel,
  }) => {
    // Create terminal session for first subtask
    await subtaskDetailsPanel.createTerminalSession();
    await page.waitForTimeout(500);

    // Send command
    await subtaskDetailsPanel.sendTerminalCommand("echo 'First Subtask'");
    await page.waitForTimeout(500);

    // Get session ID
    const sessionId1 = await page.evaluate(() => {
      const store = window.__terminalStore?.getState?.();
      return Array.from(store?.terminals?.keys() || [])[0];
    });
    await waitForTerminalOutput(page, sessionId1, "First Subtask", 10000);

    // Create second subtask and switch to it
    await taskDetailsPanel.addSubtask("Second Subtask");
    await taskDetailsPanel.selectSubtask("Second Subtask");
    await page.waitForTimeout(300);

    // Switch back to first subtask
    await taskDetailsPanel.selectSubtask("Subtask with Terminal");
    await page.waitForTimeout(300);

    // Verify terminal session still exists
    const output = await getTerminalOutput(page, sessionId1);
    expect(output).toContain("First Subtask");

    // Verify terminal is still visible
    const terminal = page.locator('[data-testid="terminal-container"]:visible');
    await expect(terminal).toBeVisible();
  });

  test("should destroy terminal session when subtask is deleted", async ({
    page,
    subtaskDetailsPanel,
  }) => {
    // Create terminal session
    await subtaskDetailsPanel.createTerminalSession();
    await page.waitForTimeout(500);

    // Get session ID
    const sessionId = await page.evaluate(() => {
      const store = window.__terminalStore?.getState?.();
      return Array.from(store?.terminals?.keys() || [])[0];
    });

    expect(sessionId).toBeDefined();

    // Delete the subtask
    page.on("dialog", (dialog) => dialog.accept());
    await subtaskDetailsPanel.deleteSubtask();
    await page.waitForTimeout(300);

    // Verify session is destroyed
    await waitForSessionDestroyed(page, sessionId, 5000);

    // Double-check in store
    const sessionExists = await page.evaluate((sid) => {
      const store = window.__terminalStore?.getState?.();
      return store?.terminals?.has(sid);
    }, sessionId);

    expect(sessionExists).toBe(false);
  });

  test("should handle multiple terminal sessions for different subtasks", async ({
    page,
    taskDetailsPanel,
    subtaskDetailsPanel,
  }) => {
    // Create terminal for first subtask
    await subtaskDetailsPanel.createTerminalSession();
    await page.waitForTimeout(500);

    await subtaskDetailsPanel.sendTerminalCommand("echo 'Session 1'");
    await page.waitForTimeout(500);

    const sessionId1 = await page.evaluate(() => {
      const store = window.__terminalStore?.getState?.();
      return Array.from(store?.terminals?.keys() || [])[0];
    });

    // Create second subtask and terminal
    await taskDetailsPanel.addSubtask("Second Terminal Subtask");
    await taskDetailsPanel.selectSubtask("Second Terminal Subtask");
    await page.waitForTimeout(300);

    await subtaskDetailsPanel.createTerminalSession();
    await page.waitForTimeout(500);

    await subtaskDetailsPanel.sendTerminalCommand("echo 'Session 2'");
    await page.waitForTimeout(500);

    const sessionId2 = await page.evaluate(() => {
      const store = window.__terminalStore?.getState?.();
      const sessions = Array.from(store?.terminals?.keys() || []);
      return sessions[sessions.length - 1];
    });

    // Verify both sessions exist
    expect(sessionId1).toBeDefined();
    expect(sessionId2).toBeDefined();
    expect(sessionId1).not.toBe(sessionId2);

    // Verify session 1 output
    const output1 = await getTerminalOutput(page, sessionId1);
    expect(output1).toContain("Session 1");

    // Verify session 2 output
    const output2 = await getTerminalOutput(page, sessionId2);
    expect(output2).toContain("Session 2");
  });

  test("should display terminal output in real-time", async ({
    page,
    subtaskDetailsPanel,
  }) => {
    // Create terminal session
    await subtaskDetailsPanel.createTerminalSession();
    await page.waitForTimeout(500);

    // Get session ID
    const sessionId = await page.evaluate(() => {
      const store = window.__terminalStore?.getState?.();
      return Array.from(store?.terminals?.keys() || [])[0];
    });

    // Send a command that produces output
    await subtaskDetailsPanel.sendTerminalCommand("pwd");
    await page.waitForTimeout(500);

    // Verify output appears
    await page.waitForFunction(
      (sid) => {
        const store = window.__terminalStore?.getState?.();
        const terminal = store?.terminals?.get(sid);
        return (terminal?.lastRenderedSnapshot?.length ?? 0) > 0;
      },
      sessionId,
      { timeout: 10000 },
    );
    const output = await getTerminalOutput(page, sessionId);
    if (!output) {
      throw new Error("Expected terminal output to be non-empty");
    }
    expect(output.length).toBeGreaterThan(0);
  });

  test("should handle terminal resize on panel switch", async ({
    page,
    taskDetailsPanel,
    subtaskDetailsPanel,
  }) => {
    // Create terminal session
    await subtaskDetailsPanel.createTerminalSession();
    await page.waitForTimeout(500);

    // Get initial terminal dimensions
    const terminalBefore = page.locator(
      '[data-testid="terminal-container"]:visible',
    );
    await terminalBefore.boundingBox();

    // Switch to another subtask (that doesn't have a terminal)
    await taskDetailsPanel.addSubtask("No Terminal Subtask");
    await taskDetailsPanel.selectSubtask("No Terminal Subtask");
    await page.waitForTimeout(300);

    // Switch back to subtask with terminal
    await taskDetailsPanel.selectSubtask("Subtask with Terminal");
    await page.waitForTimeout(300);

    // Verify terminal is visible again
    const terminalAfter = page.locator(
      '[data-testid="terminal-container"]:visible',
    );
    await expect(terminalAfter).toBeVisible();

    // Terminal should maintain reasonable dimensions
    const boxAfter = await terminalAfter.boundingBox();
    expect(boxAfter).toBeTruthy();
    if (boxAfter) {
      expect(boxAfter.width).toBeGreaterThan(0);
      expect(boxAfter.height).toBeGreaterThan(0);
    }
  });

  test("should maintain command history", async ({
    page,
    subtaskDetailsPanel,
  }) => {
    // Create terminal session
    await subtaskDetailsPanel.createTerminalSession();
    await page.waitForTimeout(500);

    const sessionId = await page.evaluate(() => {
      const store = window.__terminalStore?.getState?.();
      return Array.from(store?.terminals?.keys() || [])[0];
    });

    // Send multiple commands
    await subtaskDetailsPanel.sendTerminalCommand("echo 'Command 1'");
    await page.waitForTimeout(300);

    await subtaskDetailsPanel.sendTerminalCommand("echo 'Command 2'");
    await page.waitForTimeout(300);

    await subtaskDetailsPanel.sendTerminalCommand("echo 'Command 3'");
    await page.waitForTimeout(300);

    // Get terminal output
    await waitForTerminalOutput(page, sessionId, "Command 3", 10000);
    const output = await getTerminalOutput(page, sessionId);

    // Verify all commands are in the output
    expect(output).toContain("Command 1");
    expect(output).toContain("Command 2");
    expect(output).toContain("Command 3");
  });

  test("should handle WebSocket reconnection", async ({ page }) => {
    // This test verifies the app can handle WebSocket disconnections
    // Note: This test assumes the WebSocket server supports reconnection

    const initialStatus = await getWebSocketStatus(page);
    expect(initialStatus).toBe("Connected");

    // Simulate disconnect by closing WebSocket in the browser
    await page.evaluate(() => {
      const store = window.__terminalStore?.getState?.();
      // Access the WebSocket connection and close it
      if (store?.wsConnection) {
        store.wsConnection.close();
      }
    });

    // Wait a moment
    await page.waitForTimeout(1000);

    // The app should attempt to reconnect
    // Wait for reconnection (with timeout)
    const reconnected = await waitForWebSocketConnection(page, 10000);
    expect(reconnected).toBe(true);

    // Verify status is Connected again
    const statusAfter = await getWebSocketStatus(page);
    expect(statusAfter).toBe("Connected");
  });

  test("should clear terminal output on session recreation", async ({
    page,
    taskDetailsPanel,
    subtaskDetailsPanel,
  }) => {
    // Create terminal and send command
    await subtaskDetailsPanel.createTerminalSession();
    await page.waitForTimeout(500);

    await subtaskDetailsPanel.sendTerminalCommand("echo 'First Session'");
    await page.waitForTimeout(500);

    const sessionId1 = await page.evaluate(() => {
      const store = window.__terminalStore?.getState?.();
      return Array.from(store?.terminals?.keys() || [])[0];
    });

    // Destroy the session (by deleting subtask and recreating)
    page.on("dialog", (dialog) => dialog.accept());
    await subtaskDetailsPanel.deleteSubtask();
    if (sessionId1) {
      await waitForSessionDestroyed(page, sessionId1, 10000);
    }

    // Create new subtask and terminal
    await taskDetailsPanel.addSubtask("Fresh Subtask");
    await taskDetailsPanel.selectFirstSubtask();
    await subtaskDetailsPanel.createTerminalSession();
    await page.waitForTimeout(500);

    const sessionId2 = await page.evaluate(() => {
      const store = window.__terminalStore?.getState?.();
      return Array.from(store?.terminals?.keys() || [])[0];
    });

    // Verify it's a new session
    expect(sessionId2).not.toBe(sessionId1);

    // Verify output doesn't contain old session data
    const output = await getTerminalOutput(page, sessionId2);
    expect(output).not.toContain("First Session");
  });
});
