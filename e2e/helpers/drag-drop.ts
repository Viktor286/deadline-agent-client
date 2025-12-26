import type { Locator, Page } from "@playwright/test";

/**
 * Perform drag and drop operation using Playwright's mouse API
 * This is specifically designed to work with @dnd-kit
 *
 * @dnd-kit requires specific pointer events sequence:
 * 1. Mouse move to source drag handle
 * 2. Mouse down
 * 3. Wait for activation delay (distance constraint)
 * 4. Move to target with smooth steps
 * 5. Mouse up
 */
export async function dragAndDrop(
  page: Page,
  sourceLocator: Locator,
  targetLocator: Locator,
) {
  // Find drag handles within the source and target elements
  // The drag listeners are attached to the drag handle buttons, not the cards themselves
  const sourceDragHandle = sourceLocator.locator(
    '[aria-label*="Drag to reorder"]',
  );
  const targetDragHandle = targetLocator.locator(
    '[aria-label*="Drag to reorder"]',
  );

  // Ensure elements are in view
  await sourceDragHandle.scrollIntoViewIfNeeded();
  await targetDragHandle.scrollIntoViewIfNeeded();

  // Get bounding boxes for the drag handles
  const sourceBox = await sourceDragHandle.boundingBox();
  const targetBox = await targetDragHandle.boundingBox();

  if (!sourceBox || !targetBox) {
    throw new Error("Drag handles not found or not visible");
  }

  // Calculate center points (target at top edge for better reordering)
  const sourceX = sourceBox.x + sourceBox.width / 2;
  const sourceY = sourceBox.y + sourceBox.height / 2;
  const targetX = targetBox.x + targetBox.width / 2;
  const targetY = targetBox.y + 5; // Near top edge

  // Move to source drag handle center
  await page.mouse.move(sourceX, sourceY);

  // Press mouse button (start drag)
  await page.mouse.down();

  // Wait for @dnd-kit activation constraint
  await page.waitForTimeout(200);

  // Move to target with more steps for smoother animation
  await page.mouse.move(targetX, targetY, { steps: 20 });

  // Pause before releasing to ensure drag is registered
  await page.waitForTimeout(200);

  // Release mouse button (end drag)
  await page.mouse.up();

  // Wait for any animations to complete
  await page.waitForTimeout(500);
}

/**
 * Drag an element by a specific offset (in pixels)
 * Useful for testing drag behavior without a specific target
 */
export async function dragByOffset(
  page: Page,
  sourceLocator: Locator,
  offsetX: number,
  offsetY: number,
) {
  // Find drag handle within the source element
  const sourceDragHandle = sourceLocator.locator(
    '[aria-label*="Drag to reorder"]',
  );
  const sourceBox = await sourceDragHandle.boundingBox();

  if (!sourceBox) {
    throw new Error("Drag handle not found or not visible");
  }

  const sourceX = sourceBox.x + sourceBox.width / 2;
  const sourceY = sourceBox.y + sourceBox.height / 2;

  await page.mouse.move(sourceX, sourceY);
  await page.mouse.down();
  await page.waitForTimeout(100);

  await page.mouse.move(sourceX + offsetX, sourceY + offsetY, { steps: 10 });
  await page.waitForTimeout(50);

  await page.mouse.up();
  await page.waitForTimeout(300);
}

/**
 * Drag an element to a specific position above another element
 * Useful for precise positioning in sortable lists
 */
export async function dragAbove(
  page: Page,
  sourceLocator: Locator,
  targetLocator: Locator,
) {
  // First, ensure the elements are visible
  await sourceLocator.waitFor({ state: "visible", timeout: 5000 });
  await targetLocator.waitFor({ state: "visible", timeout: 5000 });

  const sourceDragHandle = sourceLocator.locator(
    '[aria-label*="Drag to reorder"]',
  );
  const targetDragHandle = targetLocator.locator(
    '[aria-label*="Drag to reorder"]',
  );

  // Wait for drag handles to be visible
  await sourceDragHandle.waitFor({ state: "visible", timeout: 5000 });
  await targetDragHandle.waitFor({ state: "visible", timeout: 5000 });

  // Scroll elements into view if needed
  await sourceDragHandle.scrollIntoViewIfNeeded();
  await targetDragHandle.scrollIntoViewIfNeeded();

  // Try using Playwright's built-in drag method first
  try {
    // Get target position (top edge)
    const targetBox = await targetDragHandle.boundingBox();
    if (!targetBox) {
      throw new Error("Target drag handle not found");
    }

    const targetX = targetBox.x + targetBox.width / 2;
    const targetY = targetBox.y + 5; // Near top edge

    // Use Playwright's hover + drag method
    await sourceDragHandle.hover();
    await page.waitForTimeout(100);

    await sourceDragHandle.dragTo(targetDragHandle, {
      targetPosition: { x: targetBox.width / 2, y: 5 },
    });

    await page.waitForTimeout(300);
  } catch (error) {
    console.error("Drag failed:", error);
    throw error;
  }
}

/**
 * Drag an element to a specific position below another element
 */
export async function dragBelow(
  page: Page,
  sourceLocator: Locator,
  targetLocator: Locator,
) {
  const sourceDragHandle = sourceLocator.locator(
    '[aria-label*="Drag to reorder"]',
  );
  const targetDragHandle = targetLocator.locator(
    '[aria-label*="Drag to reorder"]',
  );

  const sourceBox = await sourceDragHandle.boundingBox();
  const targetBox = await targetDragHandle.boundingBox();

  if (!sourceBox || !targetBox) {
    throw new Error("Drag handles not found or not visible");
  }

  const sourceX = sourceBox.x + sourceBox.width / 2;
  const sourceY = sourceBox.y + sourceBox.height / 2;
  const targetX = targetBox.x + targetBox.width / 2;
  const targetY = targetBox.y + targetBox.height - 5; // Position near the bottom of target

  await page.mouse.move(sourceX, sourceY);
  await page.mouse.down();
  await page.waitForTimeout(100);

  await page.mouse.move(targetX, targetY, { steps: 10 });
  await page.waitForTimeout(50);

  await page.mouse.up();
  await page.waitForTimeout(300);
}
