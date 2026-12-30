const { expect } = require('@playwright/test');
const { createBdd } = require('playwright-bdd');
const { test } = require('../fixtures');
const { filterButton, items, resetTodos, createTodo } = require('../helpers');

const { Given, When } = createBdd(test);

// Seeds the temporary database through the public API and opens the page.
Given(
  'the list has {int} completed and {int} incomplete todos',
  async ({ page, request, world }, completed, incomplete) => {
    await resetTodos(request);
    for (let i = 1; i <= completed; i += 1) await createTodo(request, `Done ${i}`, true);
    for (let i = 1; i <= incomplete; i += 1) await createTodo(request, `Open ${i}`);
    world.completed = completed;
    world.total = completed + incomplete;

    await page.goto('/');
    // Wait for the first render, so later checks do not pass on the initial static markup.
    await expect(items(page)).toHaveCount(world.total);
    await expect(page.locator('#count')).toHaveText(
      `${incomplete} ${incomplete === 1 ? 'item' : 'items'} left`,
    );
  },
);

Given('the {string} filter is selected', async ({ page }, name) => {
  const button = filterButton(page, name);
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
});

When('I select the {string} filter', async ({ page }, name) => {
  await filterButton(page, name).click();
});

// Ticks the first incomplete todo that is currently visible.
When('I mark a todo as completed', async ({ page, world }) => {
  const row = page
    .locator('#list li')
    .filter({ has: page.locator('input[type="checkbox"]:not(:checked)') })
    .first();
  world.markedTitle = await row.locator('span').textContent();

  const patched = page.waitForResponse(
    (res) => res.request().method() === 'PATCH' && res.url().includes('/api/todos/'),
  );
  await row.locator('input[type="checkbox"]').click();
  expect((await patched).status(), 'PATCH should succeed').toBe(200);
});
