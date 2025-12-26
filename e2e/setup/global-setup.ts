import { chromium } from "@playwright/test";

/**
 * Global setup script run before all tests
 * Checks for WebSocket server availability and logs warnings
 */
async function globalSetup() {
  console.log("\n🔧 Running global setup...\n");

  const browser = await chromium.launch();
  const page = await browser.newPage();

  try {
    // Check if Next.js dev server will be available
    console.log("✓ Playwright will start Next.js dev server automatically");

    // Check for WebSocket server availability
    console.log(
      "⏳ Checking WebSocket server availability at ws://localhost:3001/ws...",
    );

    try {
      // Navigate to the app
      await page.goto("http://localhost:3000", { timeout: 10000 });

      // Wait a moment for the app to attempt WebSocket connection
      await page.waitForTimeout(2000);

      // Check WebSocket connection status
      const wsStatus = await page.evaluate(() => {
        const store = (window as any).__terminalStore?.getState?.();
        return store?.connectionStatus ?? "Unknown";
      });

      if (wsStatus === "Connected") {
        console.log("✓ WebSocket server is available");
        console.log("✓ Terminal tests will run\n");
      } else {
        console.log("⚠  WebSocket server not available");
        console.log("⚠  Terminal tests will be skipped");
        console.log("⚠  To run terminal tests, start the WebSocket server:");
        console.log("   node server.js (or equivalent)\n");
      }
    } catch (error) {
      console.log("⚠  Could not check WebSocket server status");
      console.log("⚠  Terminal tests may be skipped\n");
    }
  } catch (error) {
    console.error("✗ Global setup failed:", error);
    throw error;
  } finally {
    await browser.close();
  }

  console.log("✓ Global setup complete\n");
}

export default globalSetup;
