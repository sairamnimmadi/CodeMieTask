// Steps that set up or inspect server state through the API. They are shared by all features.
const { expect, Given, Then } = require('../fixtures');

async function createTodo(request, title, completed) {
  const created = await request.post('/api/todos', { data: { title } });
  expect(created.status()).toBe(201);
  const todo = await created.json();
  if (completed) {
    const patched = await request.patch(`/api/todos/${todo.id}`, { data: { completed: true } });
    expect(patched.status()).toBe(200);
  }
  return todo;
}

async function storedTitles(request) {
  const list = await request.get('/api/todos');
  expect(list.status()).toBe(200);
  return (await list.json()).map((todo) => todo.title);
}

Given('an active task {string} exists', async ({ request, world }, title) => {
  world.todo = await createTodo(request, title, false);
});

Given('a completed task {string} exists', async ({ request, world }, title) => {
  world.todo = await createTodo(request, title, true);
});

Then('the server stores a task titled {string}', async ({ request }, title) => {
  expect(await storedTitles(request)).toContain(title);
});

Then('the server does not store a task titled {string}', async ({ request }, title) => {
  expect(await storedTitles(request)).not.toContain(title);
});
