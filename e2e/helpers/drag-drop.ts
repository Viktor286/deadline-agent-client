import type { Locator, Page } from "@playwright/test";

/**
 * Perform drag and drop operation using Playwright's mouse API
 * This is specifically designed to work with @dnd-kit
 *
 * @dnd-kit requires specific pointer events sequence:
 * 1. Mouse move to source center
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
  // Get bounding boxes for both elements
  const sourceBox = await sourceLocator.boundingBox();
  const targetBox = await targetLocator.boundingBox();

  if (!sourceBox || !targetBox) {
    throw new Error("Source or target element not found or not visible");
  }

  // Calculate center points
  const sourceX = sourceBox.x + sourceBox.width / 2;
  const sourceY = sourceBox.y + sourceBox.height / 2;
  const targetX = targetBox.x + targetBox.width / 2;
  const targetY = targetBox.y + targetBox.height / 2;

  // Move to source element center
  await page.mouse.move(sourceX, sourceY);

  // Press mouse button (start drag)
  await page.mouse.down();

  // Wait for @dnd-kit activation constraint
  // By default, @dnd-kit requires 3px movement or 250ms delay
  await page.waitForTimeout(100);

  // Move to target with steps for smooth animation
  await page.mouse.move(targetX, targetY, { steps: 10 });

  // Small pause before releasing to ensure drag is registered
  await page.waitForTimeout(50);

  // Release mouse button (end drag)
  await page.mouse.up();

  // Wait for any animations to complete
  await page.waitForTimeout(300);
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
  const sourceBox = await sourceLocator.boundingBox();

  if (!sourceBox) {
    throw new Error("Source element not found or not visible");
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
  const sourceBox = await sourceLocator.boundingBox();
  const targetBox = await targetLocator.boundingBox();

  if (!sourceBox || !targetBox) {
    throw new Error("Source or target element not found or not visible");
  }

  const sourceX = sourceBox.x + sourceBox.width / 2;
  const sourceY = sourceBox.y + sourceBox.height / 2;
  const targetX = targetBox.x + targetBox.width / 2;
  const targetY = targetBox.y + 5; // Position near the top of target

  await page.mouse.move(sourceX, sourceY);
  await page.mouse.down();
  await page.waitForTimeout(100);

  await page.mouse.move(targetX, targetY, { steps: 10 });
  await page.waitForTimeout(50);

  await page.mouse.up();
  await page.waitForTimeout(300);
}

/**
 * Drag an element to a specific position below another element
 */
export async function dragBelow(
  page: Page,
  sourceLocator: Locator,
  targetLocator: Locator,
) {
  const sourceBox = await sourceLocator.boundingBox();
  const targetBox = await targetLocator.boundingBox();

  if (!sourceBox || !targetBox) {
    throw new Error("Source or target element not found or not visible");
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
