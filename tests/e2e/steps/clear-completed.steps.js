const { expect } = require('@playwright/test');
const { createBdd } = require('playwright-bdd');
const { test } = require('../fixtures');
const { items, storedTodos, chooseClearCompleted } = require('../helpers');

const { Given, When, Then } = createBdd(test);

// Makes the next `count` DELETE requests from the page fail with a 500.
// The failed todos stay in the database, so the reload after the failure can be checked.
Given('the delete request fails for {int} completed todo', async ({ page, world }, count) => {
  world.deleteFailuresLeft = count;
  await page.route('**/api/todos/*', async (route) => {
    if (route.request().method() === 'DELETE' && world.deleteFailuresLeft > 0) {
      world.deleteFailuresLeft -= 1;
      world.failuresInjected += 1;
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'internal error' }),
      });
      return;
    }
    await route.continue();
  });
});

When('I choose "Clear completed" and confirm', async ({ page, world }) => {
  await chooseClearCompleted(page, world, true);
});

When('I choose "Clear completed" and cancel', async ({ page, world }) => {
  await chooseClearCompleted(page, world, false);
});

Then('all completed todos are deleted', async ({ page, request }) => {
  await expect(page.locator('#list li.done')).toHaveCount(0);
  const stored = await storedTodos(request);
  expect(stored.filter((todo) => todo.completed), 'no completed todo may remain stored').toEqual([]);
});

Then('the {int} incomplete todo remains', async ({ page, request }, count) => {
  await expect(items(page)).toHaveCount(count);
  const stored = await storedTodos(request);
  expect(stored).toHaveLength(count);
  expect(stored.every((todo) => !todo.completed)).toBe(true);
});

Then('no todo is deleted', async ({ page, request, world }) => {
  const stored = await storedTodos(request);
  expect(stored, 'every seeded todo must still be stored').toHaveLength(world.total);
  expect(world.deleteRequests, 'no DELETE request may be sent after cancelling').toBe(0);
  await expect(items(page)).toHaveCount(world.total);
});

Then('the {string} control is disabled', async ({ page }, name) => {
  expect(name).toBe('Clear completed');
  await expect(page.locator('#clear-completed')).toBeDisabled();
});

Then('an error message {string} is shown', async ({ page, world }, text) => {
  expect(world.failuresInjected, 'the failure must really have been injected').toBeGreaterThan(0);
  await expect(page.locator('#error')).toBeVisible();
  await expect(page.locator('#error')).toHaveText(text);
});

// The page must show exactly what is stored: the failed todo is still listed, the rest are gone.
Then('the list is reloaded from the server so the screen matches stored data', async ({ page, request, world }) => {
  const stored = await storedTodos(request);
  const expectedLeft = world.total - (world.completed - world.failuresInjected);
  expect(stored, 'stored todos after the partial failure').toHaveLength(expectedLeft);

  await expect(items(page)).toHaveCount(stored.length);
  const shown = await page.locator('#list li span').allTextContents();
  expect(shown.sort()).toEqual(stored.map((todo) => todo.title).sort());
  await expect(page.locator('#list li.done')).toHaveCount(
    stored.filter((todo) => todo.completed).length,
  );
});
