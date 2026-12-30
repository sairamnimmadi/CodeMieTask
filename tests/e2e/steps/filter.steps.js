const { expect } = require('@playwright/test');
const { createBdd } = require('playwright-bdd');
const { test } = require('../fixtures');
const { filterButton, items, titleLocator } = require('../helpers');

const { Then } = createBdd(test);

Then('only {int} incomplete todos are shown', async ({ page }, count) => {
  await expect(items(page)).toHaveCount(count);
  // No visible row may be marked done, and every row must be an incomplete one.
  await expect(page.locator('#list li.done')).toHaveCount(0);
  await expect(page.locator('#list input[type="checkbox"]:checked')).toHaveCount(0);
});

Then('only {int} completed todo is shown', async ({ page }, count) => {
  await expect(items(page)).toHaveCount(count);
  await expect(page.locator('#list li.done')).toHaveCount(count);
  await expect(page.locator('#list input[type="checkbox"]:not(:checked)')).toHaveCount(0);
});

Then('the list shows {int} todos', async ({ page }, count) => {
  await expect(items(page)).toHaveCount(count);
});

Then('that todo disappears from the list', async ({ page, world }) => {
  expect(world.markedTitle, 'a todo must have been marked first').toBeTruthy();
  await expect(titleLocator(page, world.markedTitle)).toHaveCount(0);
});

Then('the {string} filter is still selected', async ({ page }, name) => {
  await expect(filterButton(page, name)).toHaveAttribute('aria-pressed', 'true');
});

Then('the empty-state message is shown', async ({ page }) => {
  await expect(page.locator('#empty')).toBeVisible();
  await expect(items(page)).toHaveCount(0);
});

Then('the message reads {string}', async ({ page }, text) => {
  await expect(page.locator('#empty')).toHaveText(text);
});
