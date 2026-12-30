const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { createRepository } = require('../src/db');

let server;
let base;
const repo = createRepository(':memory:');

before(async () => {
  server = createApp(repo).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.close();
  repo.close();
});

const send = (method, path, body) =>
  fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

test('serves the web page', async () => {
  const res = await fetch(base);
  assert.equal(res.status, 200);
  assert.match(await res.text(), /<h1>To-Do<\/h1>/);
});

test('create, list, complete and delete a todo', async () => {
  const created = await send('POST', '/api/todos', { title: '  Write stories  ' });
  assert.equal(created.status, 201);
  const todo = await created.json();
  assert.equal(todo.title, 'Write stories');
  assert.equal(todo.completed, false);

  const listed = await (await fetch(`${base}/api/todos`)).json();
  assert.deepEqual(listed.map((t) => t.id), [todo.id]);

  const patched = await send('PATCH', `/api/todos/${todo.id}`, { completed: true });
  assert.equal((await patched.json()).completed, true);

  assert.equal((await send('DELETE', `/api/todos/${todo.id}`)).status, 204);
  assert.equal((await send('DELETE', `/api/todos/${todo.id}`)).status, 404);
});

test('rejects invalid input', async () => {
  assert.equal((await send('POST', '/api/todos', { title: '   ' })).status, 400);
  assert.equal((await send('POST', '/api/todos', { title: 'x'.repeat(201) })).status, 400);
  assert.equal((await send('POST', '/api/todos', '{bad json')).status, 400);
  assert.equal((await send('PATCH', '/api/todos/1', { completed: 'yes' })).status, 400);
  assert.equal((await send('PATCH', '/api/todos/999', { completed: true })).status, 404);
});

// Creates a todo for a test and returns it.
const createTodo = async (title) => (await send('POST', '/api/todos', { title })).json();
const getTodo = async (id) => (await (await fetch(`${base}/api/todos`)).json()).find((t) => t.id === id);

test('PATCH and DELETE return 400 "invalid id" for a malformed id', async () => {
  for (const id of ['abc', '0', '-1', '1.5', '1e3', '01', '99999999999999999999']) {
    const patched = await send('PATCH', `/api/todos/${id}`, { completed: true });
    assert.equal(patched.status, 400, `PATCH ${id}`);
    assert.deepEqual(await patched.json(), { error: 'invalid id' });

    const deleted = await send('DELETE', `/api/todos/${id}`);
    assert.equal(deleted.status, 400, `DELETE ${id}`);
    assert.deepEqual(await deleted.json(), { error: 'invalid id' });
  }
});

test('PATCH and DELETE still return 404 for a well-formed id that does not exist', async () => {
  const patched = await send('PATCH', '/api/todos/999999', { completed: true });
  assert.equal(patched.status, 404);
  assert.deepEqual(await patched.json(), { error: 'todo not found' });

  const deleted = await send('DELETE', '/api/todos/999999');
  assert.equal(deleted.status, 404);
  assert.deepEqual(await deleted.json(), { error: 'todo not found' });
});

test('PATCH edits the title, trims it and leaves completed unchanged', async () => {
  const todo = await createTodo('Buy mlik');
  await send('PATCH', `/api/todos/${todo.id}`, { completed: true });

  const res = await send('PATCH', `/api/todos/${todo.id}`, { title: '  Buy milk  ' });
  assert.equal(res.status, 200);
  const updated = await res.json();
  assert.equal(updated.title, 'Buy milk');
  assert.equal(updated.completed, true);

  const stored = await getTodo(todo.id);
  assert.equal(stored.title, 'Buy milk');
  assert.equal(stored.completed, true);

  await send('DELETE', `/api/todos/${todo.id}`);
});

test('PATCH with only completed still works', async () => {
  const todo = await createTodo('Backward compatible');

  const res = await send('PATCH', `/api/todos/${todo.id}`, { completed: true });
  assert.equal(res.status, 200);
  const updated = await res.json();
  assert.equal(updated.completed, true);
  assert.equal(updated.title, 'Backward compatible');

  await send('DELETE', `/api/todos/${todo.id}`);
});

test('PATCH updates title and completed together', async () => {
  const todo = await createTodo('Both fields');

  const res = await send('PATCH', `/api/todos/${todo.id}`, { title: 'Both changed', completed: true });
  assert.equal(res.status, 200);
  const updated = await res.json();
  assert.equal(updated.title, 'Both changed');
  assert.equal(updated.completed, true);

  await send('DELETE', `/api/todos/${todo.id}`);
});

test('PATCH accepts a title of exactly 200 characters', async () => {
  const todo = await createTodo('Short');
  const longTitle = 'x'.repeat(200);

  const res = await send('PATCH', `/api/todos/${todo.id}`, { title: longTitle });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).title, longTitle);

  await send('DELETE', `/api/todos/${todo.id}`);
});

test('PATCH rejects a bad title and keeps the original', async () => {
  const todo = await createTodo('Original title');

  for (const title of ['', '   ', 'x'.repeat(201), 5, null, ['a'], { a: 1 }]) {
    const res = await send('PATCH', `/api/todos/${todo.id}`, { title });
    assert.equal(res.status, 400, JSON.stringify(title));
    assert.deepEqual(await res.json(), { error: 'title must be 1-200 characters' });
  }
  assert.equal((await getTodo(todo.id)).title, 'Original title');

  await send('DELETE', `/api/todos/${todo.id}`);
});

test('PATCH rejects a body with neither title nor completed', async () => {
  const todo = await createTodo('Needs a field');

  for (const body of [{}, { other: 1 }, []]) {
    const res = await send('PATCH', `/api/todos/${todo.id}`, body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.deepEqual(await res.json(), { error: 'title or completed is required' });
  }

  await send('DELETE', `/api/todos/${todo.id}`);
});

test('PATCH rejects a non-boolean completed', async () => {
  const todo = await createTodo('Wrong type');

  for (const completed of ['yes', 1, null]) {
    const res = await send('PATCH', `/api/todos/${todo.id}`, { completed });
    assert.equal(res.status, 400, JSON.stringify(completed));
    assert.deepEqual(await res.json(), { error: 'completed must be true or false' });
  }
  assert.equal((await getTodo(todo.id)).completed, false);

  await send('DELETE', `/api/todos/${todo.id}`);
});

test('PATCH rejects the whole request when any field is invalid', async () => {
  const todo = await createTodo('Atomic');

  const badCompleted = await send('PATCH', `/api/todos/${todo.id}`, { title: 'Changed', completed: 'yes' });
  assert.equal(badCompleted.status, 400);

  const badTitle = await send('PATCH', `/api/todos/${todo.id}`, { title: '   ', completed: true });
  assert.equal(badTitle.status, 400);

  const stored = await getTodo(todo.id);
  assert.equal(stored.title, 'Atomic');
  assert.equal(stored.completed, false);

  await send('DELETE', `/api/todos/${todo.id}`);
});

test('PATCH with a valid title on a missing id returns 404', async () => {
  const res = await send('PATCH', '/api/todos/999999', { title: 'Valid title' });
  assert.equal(res.status, 404);
  assert.deepEqual(await res.json(), { error: 'todo not found' });
});

test('PATCH validates the body before looking up the id', async () => {
  const res = await send('PATCH', '/api/todos/999999', {});
  assert.equal(res.status, 400);
});

test('page contains the filter controls and keeps the existing elements', async () => {
  const html = await (await fetch(base)).text();
  assert.match(html, /<h1>To-Do<\/h1>/);
  for (const id of ['add-form', 'title', 'error', 'list', 'empty', 'filters']) {
    assert.ok(html.includes(`id="${id}"`), `missing #${id}`);
  }
  for (const value of ['all', 'active', 'completed']) {
    assert.ok(html.includes(`data-filter="${value}"`), `missing filter ${value}`);
  }
});
