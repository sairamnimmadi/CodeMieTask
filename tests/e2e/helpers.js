// Helpers shared by the step definitions. They register no steps.
const { expect } = require('@playwright/test');

const FILTERS = ['all', 'active', 'completed'];

function filterButton(page, name) {
  const key = String(name).toLowerCase();
  if (!FILTERS.includes(key)) {
    throw new Error(`Unknown filter "${name}". Expected one of: All, Active, Completed.`);
  }
  return page.locator(`#filters button[data-filter="${key}"]`);
}

function items(page) {
  return page.locator('#list li');
}

function titleLocator(page, title) {
  return page.locator('#list li span').filter({ hasText: new RegExp(`^${title}$`) });
}

async function storedTodos(request) {
  const res = await request.get('/api/todos');
  expect(res.ok(), 'GET /api/todos should succeed').toBeTruthy();
  return res.json();
}

// Empties the temporary database through the public API, so every scenario starts clean.
async function resetTodos(request) {
  for (const todo of await storedTodos(request)) {
    const res = await request.delete(`/api/todos/${todo.id}`);
    expect(res.status(), `DELETE /api/todos/${todo.id}`).toBe(204);
  }
}

async function createTodo(request, title, completed = false) {
  const created = await request.post('/api/todos', { data: { title } });
  expect(created.status(), `POST /api/todos "${title}"`).toBe(201);
  const todo = await created.json();
  if (completed) {
    const patched = await request.patch(`/api/todos/${todo.id}`, { data: { completed: true } });
    expect(patched.status(), `PATCH /api/todos/${todo.id}`).toBe(200);
  }
  return todo;
}

// The confirmation text the page is expected to show (see clearCompleted in public/app.js).
function expectedConfirmMessage(count) {
  return `Delete ${count} completed ${count === 1 ? 'task' : 'tasks'}?`;
}

// Clicks "Clear completed", answers the confirm dialog, and checks the dialog text.
async function chooseClearCompleted(page, world, accept) {
  world.dialogMessage = null;
  world.deleteRequests = 0;
  page.on('request', (req) => {
    if (req.method() === 'DELETE' && /\/api\/todos\/\d+/.test(req.url())) world.deleteRequests += 1;
  });
  const dialogShown = page.waitForEvent('dialog');
  const clicking = page.locator('#clear-completed').click();
  const dialog = await dialogShown;
  world.dialogMessage = dialog.message();
  if (accept) await dialog.accept();
  else await dialog.dismiss();
  await clicking;
  expect(world.dialogMessage, 'the confirmation should name the number of completed tasks')
    .toBe(expectedConfirmMessage(world.completed));
}

module.exports = {
  filterButton,
  items,
  titleLocator,
  storedTodos,
  resetTodos,
  createTodo,
  expectedConfirmMessage,
  chooseClearCompleted,
};