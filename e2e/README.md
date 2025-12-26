# E2E Tests

End-to-end tests for the Task Management application using Playwright.

## Overview

This test suite covers:
- ✅ Task CRUD operations
- ✅ Subtask management
- ✅ Selection state across panels
- 🔄 Data persistence (to be implemented)
- 🔄 Drag & drop functionality (to be implemented)
- 🔄 Notes system (to be implemented)
- 🔄 Terminal integration with WebSocket (to be implemented)

## Prerequisites

1. **Playwright** - Already installed
2. **Next.js app** - Running on `http://localhost:3000` (started automatically by Playwright)
3. **WebSocket server** (optional) - Required only for terminal tests, running on `ws://localhost:3001/ws`

## Running Tests

### Run all tests
```bash
npm run test:e2e
```

### Run with UI mode (interactive)
```bash
npm run test:e2e:ui
```

### Run in debug mode
```bash
npm run test:e2e:debug
```

### Run specific test file
```bash
npx playwright test e2e/tests/01-task-crud.spec.ts
```

### Run tests in headed mode (see browser)
```bash
npx playwright test --headed
```

### View test report
```bash
npm run test:e2e:report
```

## Test Structure

```
e2e/
├── fixtures/           # Test data and custom Playwright fixtures
├── helpers/            # Utility functions for common operations
├── page-objects/       # Page Object Model for UI components
├── tests/              # Test specifications
└── setup/              # Global setup scripts
```

## Writing Tests

### Use Custom Fixtures

```typescript
import { test, expect } from '../fixtures/base-fixtures';

test('my test', async ({ taskListPanel, taskDetailsPanel }) => {
  // Use page objects directly
  await taskListPanel.addTask('My Task');
  await expect(taskListPanel.getTaskByTitle('My Task')).toBeVisible();
});
```

### Available Page Objects

- **taskListPanel** - Left panel with task list and quick add form
- **taskDetailsPanel** - Middle panel with task details and subtask list
- **subtaskDetailsPanel** - Right panel with subtask details and terminal

### Helper Functions

```typescript
import { clearStorage } from '../helpers/storage';
import { waitForHydration } from '../helpers/waiters';
import { dragAndDrop } from '../helpers/drag-drop';

// Clear localStorage before tests
await clearStorage(page);

// Wait for app to be ready
await waitForHydration(page);

// Drag and drop items
await dragAndDrop(page, sourceLocator, targetLocator);
```

## Test Data

Use factory functions from `test-data.ts`:

```typescript
import { createTestTask, createTestSubtask } from '../fixtures/test-data';

const task = createTestTask('project-id', { title: 'Custom Task' });
const subtask = createTestSubtask('task-id', { status: 'in_progress' });
```

## Known Limitations

1. **WebSocket Tests**: Terminal tests require the WebSocket server to be running separately
2. **Drag & Drop**: Tests may be flaky due to timing; retries are configured
3. **Browser Compatibility**: Tests run on Chromium, Firefox, and WebKit

## Debugging

### Take screenshots
```typescript
await page.screenshot({ path: 'debug.png' });
```

### View traces
After a test failure, traces are automatically saved. View them with:
```bash
npx playwright show-trace trace.zip
```

### Console logs
```typescript
page.on('console', msg => console.log(msg.text()));
```

## CI/CD

Tests are configured for local development. For CI:
1. Update `playwright.config.ts` workers and retries
2. Ensure WebSocket server starts in CI environment
3. Add GitHub Actions workflow (template in plan)

## Troubleshooting

### Tests fail with "timeout"
- Increase timeout in `playwright.config.ts`
- Check if Next.js dev server started properly
- Verify Zustand hydration wait time (currently 300ms)

### WebSocket tests skip
- Start the WebSocket server: `node server.js`
- Check server is accessible at `ws://localhost:3001/ws`

### Drag & drop tests fail
- Increase wait times in `drag-drop.ts` helper
- Check `@dnd-kit` activation constraints

### Storage-related failures
- Ensure `clearStorage()` is called in `beforeEach`
- Check localStorage key matches: `"task-management-storage"`

## Future Improvements

- [ ] Add visual regression testing
- [ ] Implement remaining test files (drag-drop, notes, terminal, persistence)
- [ ] Add API-level tests
- [ ] Performance testing with Playwright metrics
- [ ] Parallel test execution optimization
