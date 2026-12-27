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
