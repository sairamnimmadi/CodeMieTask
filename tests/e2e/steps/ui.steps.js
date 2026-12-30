// Browser steps for the edit-title and filter features.
const { expect, Given, When, Then } = require('../fixtures');

const rows = (page) => page.getByTestId('todo-list').getByRole('listitem');
// Finds a row in view mode by its exact title text. A row that is being edited has no title text.
const row = (page, title) => rows(page).filter({ has: page.getByText(title, { exact: true }) });
const filterButton = (page, name) => page.locator('#filters').getByRole('button', { name, exact: true });
const editInput = (page) => page.locator('.edit-input');

const isTodoListRequest = (response, method) =>
  new URL(response.url()).pathname === '/api/todos' && response.request().method() === method;

Given('the to-do app is open', async ({ page }) => {
  const firstLoad = page.waitForResponse((response) => isTodoListRequest(response, 'GET'));
  await page.goto('/');
  await firstLoad;
  await expect(page.getByRole('heading', { name: 'To-Do' })).toBeVisible();
});

Given('I mark the page so that a reload can be detected', async ({ page }) => {
  await page.evaluate(() => {
    window.__e2eNotReloaded = true;
  });
});

Given('the {string} filter is selected', async ({ page }, name) => {
  await filterButton(page, name).click();
  await expect(filterButton(page, name)).toHaveAttribute('aria-pressed', 'true');
});

When('I select the {string} filter', async ({ page }, name) => {
  await filterButton(page, name).click();
});

When('I tick {string}', async ({ page }, title) => {
  // click() and not check(): under the Active filter the row disappears right after the click.
  await row(page, title).getByRole('checkbox').click();
});

When('I add a task {string}', async ({ page }, title) => {
  const posted = page.waitForResponse((response) => isTodoListRequest(response, 'POST'));
  await page.getByLabel('New task').fill(title);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await posted;
});

When('I click Edit for {string}', async ({ page }, title) => {
  await page.getByRole('button', { name: `Edit ${title}`, exact: true }).click();
  await expect(editInput(page)).toBeVisible();
});

When('I change the title to {string}', async ({ page }, title) => {
  await editInput(page).fill(title);
});

// The edit field has maxlength=200, so typing cannot exceed it. Setting the value directly
// simulates a client that bypasses the limit, which the server must still reject.
When('I set the edit field to {int} characters bypassing the length limit', async ({ page }, count) => {
  await editInput(page).evaluate((element, length) => {
    element.value = 'x'.repeat(length);
  }, count);
});

When('I save the edit', async ({ page }) => {
  await page.getByRole('button', { name: 'Save', exact: true }).click();
});

When('I cancel the edit', async ({ page }) => {
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
});

When('another client deletes the task {string}', async ({ request }, title) => {
  const list = await request.get('/api/todos');
  expect(list.status()).toBe(200);
  const todo = (await list.json()).find((item) => item.title === title);
  expect(todo, `task "${title}" should exist before it is deleted`).toBeTruthy();
  const removed = await request.delete(`/api/todos/${todo.id}`);
  expect(removed.status()).toBe(204);
});

Then('the list shows {string}', async ({ page }, title) => {
  await expect(row(page, title)).toHaveCount(1);
});

Then('the list does not show {string}', async ({ page }, title) => {
  await expect(row(page, title)).toHaveCount(0);
});

Then('the list shows {int} task(s)', async ({ page }, count) => {
  await expect(rows(page)).toHaveCount(count);
});

Then('the task {string} is completed', async ({ page }, title) => {
  await expect(row(page, title).getByRole('checkbox')).toBeChecked();
});

Then('the task {string} is not completed', async ({ page }, title) => {
  await expect(row(page, title).getByRole('checkbox')).not.toBeChecked();
});

Then('the error {string} is shown', async ({ page }, message) => {
  await expect(page.locator('#error')).toBeVisible();
  await expect(page.locator('#error')).toHaveText(message);
});

Then('no error is shown', async ({ page }) => {
  await expect(page.locator('#error')).toBeHidden();
});

Then('the empty message {string} is shown', async ({ page }, message) => {
  await expect(page.locator('#empty')).toBeVisible();
  await expect(page.locator('#empty')).toHaveText(message);
});

Then('the {string} filter is shown as selected', async ({ page }, name) => {
  await expect(filterButton(page, name)).toHaveAttribute('aria-pressed', 'true');
});

Then('the edit field is open', async ({ page }) => {
  await expect(editInput(page)).toBeVisible();
});

Then('the edit field is closed', async ({ page }) => {
  await expect(editInput(page)).toHaveCount(0);
});

Then('the page has not been reloaded', async ({ page }) => {
  expect(await page.evaluate(() => window.__e2eNotReloaded === true)).toBe(true);
});
