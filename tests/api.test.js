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

test('serves the front-end logic module', async () => {
  const res = await fetch(`${base}/todo-logic.js`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /javascript/);
  assert.match(await res.text(), /filterTodos/);
});

test('page loads the logic module before the app script and has the new controls', async () => {
  const html = await (await fetch(base)).text();
  assert.ok(html.indexOf('src="todo-logic.js"') !== -1);
  assert.ok(html.indexOf('src="todo-logic.js"') < html.indexOf('src="app.js"'));
  for (const id of ['count', 'filters', 'clear-completed']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  for (const value of ['all', 'active', 'completed']) {
    assert.match(html, new RegExp(`data-filter="${value}"`));
  }
});

test('lists todos newest first', async () => {
  const first = await (await send('POST', '/api/todos', { title: 'first' })).json();
  const second = await (await send('POST', '/api/todos', { title: 'second' })).json();
  const listed = await (await fetch(`${base}/api/todos`)).json();
  assert.deepEqual(listed.map((t) => t.id), [second.id, first.id]);
  assert.equal((await send('DELETE', `/api/todos/${first.id}`)).status, 204);
  assert.equal((await send('DELETE', `/api/todos/${second.id}`)).status, 204);
});

test('clearing completed todos with the existing delete keeps open ones', async () => {
  const a = await (await send('POST', '/api/todos', { title: 'done one' })).json();
  const b = await (await send('POST', '/api/todos', { title: 'still open' })).json();
  const c = await (await send('POST', '/api/todos', { title: 'done two' })).json();
  await send('PATCH', `/api/todos/${a.id}`, { completed: true });
  await send('PATCH', `/api/todos/${c.id}`, { completed: true });

  const before = await (await fetch(`${base}/api/todos`)).json();
  for (const todo of before.filter((t) => t.completed)) {
    assert.equal((await send('DELETE', `/api/todos/${todo.id}`)).status, 204);
  }
  const after = await (await fetch(`${base}/api/todos`)).json();
  assert.deepEqual(after.map((t) => t.id), [b.id]);
  assert.equal(after[0].completed, false);

  // Deleting an already-removed todo returns 404, which the page treats as "already gone".
  assert.equal((await send('DELETE', `/api/todos/${a.id}`)).status, 404);
  assert.equal((await send('DELETE', `/api/todos/${b.id}`)).status, 204);
});

test('non-numeric ids return 404', async () => {
  assert.equal((await send('DELETE', '/api/todos/abc')).status, 404);
  assert.equal((await send('PATCH', '/api/todos/abc', { completed: true })).status, 404);
});