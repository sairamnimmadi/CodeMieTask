const { test } = require('node:test');
const assert = require('node:assert/strict');
const logic = require('../public/todo-logic.js');

// Same order as the API returns: newest first (id DESC).
const sample = () => [
  { id: 3, title: 'c', completed: false },
  { id: 2, title: 'b', completed: true },
  { id: 1, title: 'a', completed: false },
];

const ids = (todos) => todos.map((todo) => todo.id);

test('filterTodos "all" returns every todo in the same order', () => {
  assert.deepEqual(ids(logic.filterTodos(sample(), 'all')), [3, 2, 1]);
});

test('filterTodos "active" returns only incomplete todos', () => {
  assert.deepEqual(ids(logic.filterTodos(sample(), 'active')), [3, 1]);
});

test('filterTodos "completed" returns only completed todos', () => {
  assert.deepEqual(ids(logic.filterTodos(sample(), 'completed')), [2]);
});

test('filterTodos treats an unknown filter as "all"', () => {
  assert.deepEqual(ids(logic.filterTodos(sample(), 'bogus')), [3, 2, 1]);
  assert.deepEqual(ids(logic.filterTodos(sample(), undefined)), [3, 2, 1]);
});

test('filterTodos returns an empty list when nothing matches', () => {
  const noneDone = sample().map((todo) => ({ ...todo, completed: false }));
  assert.deepEqual(logic.filterTodos(noneDone, 'completed'), []);
  assert.deepEqual(logic.filterTodos([], 'active'), []);
});

test('filterTodos does not change the input array', () => {
  const todos = sample();
  logic.filterTodos(todos, 'active');
  logic.filterTodos(todos, 'all').pop();
  assert.deepEqual(ids(todos), [3, 2, 1]);
});

test('countActive and countCompleted count the full list', () => {
  assert.equal(logic.countActive(sample()), 2);
  assert.equal(logic.countCompleted(sample()), 1);
  assert.equal(logic.countActive([]), 0);
  assert.equal(logic.countCompleted([]), 0);
});

test('itemsLeftLabel uses singular for 1 and plural otherwise', () => {
  assert.equal(logic.itemsLeftLabel(0), '0 items left');
  assert.equal(logic.itemsLeftLabel(1), '1 item left');
  assert.equal(logic.itemsLeftLabel(2), '2 items left');
});

test('emptyMessage differs per filter', () => {
  assert.equal(logic.emptyMessage('all'), 'No tasks yet.');
  assert.equal(logic.emptyMessage('active'), 'No active tasks.');
  assert.equal(logic.emptyMessage('completed'), 'No completed tasks.');
  assert.equal(logic.emptyMessage('bogus'), 'No tasks yet.');
});

test('clearCompleted deletes only completed todos', async () => {
  const todos = [
    { id: 4, title: 'd', completed: true },
    { id: 3, title: 'c', completed: false },
    { id: 2, title: 'b', completed: true },
  ];
  const removed = [];
  const result = await logic.clearCompleted(todos, async (id) => { removed.push(id); });
  assert.deepEqual(removed.sort(), [2, 4]);
  assert.deepEqual(result, { total: 2, failed: 0 });
});

test('clearCompleted does nothing when no todo is completed', async () => {
  let calls = 0;
  const open = sample().map((todo) => ({ ...todo, completed: false }));
  const result = await logic.clearCompleted(open, async () => { calls += 1; });
  assert.equal(calls, 0);
  assert.deepEqual(result, { total: 0, failed: 0 });
});

test('clearCompleted reports a partial failure and still tries every todo', async () => {
  const todos = [
    { id: 3, title: 'c', completed: true },
    { id: 2, title: 'b', completed: true },
    { id: 1, title: 'a', completed: true },
  ];
  const attempted = [];
  const result = await logic.clearCompleted(todos, async (id) => {
    attempted.push(id);
    if (id === 2) throw Object.assign(new Error('internal error'), { status: 500 });
  });
  assert.deepEqual(attempted.sort(), [1, 2, 3]);
  assert.deepEqual(result, { total: 3, failed: 1 });
});

test('clearCompleted counts a 404 as already gone, not as a failure', async () => {
  const todos = [
    { id: 2, title: 'b', completed: true },
    { id: 1, title: 'a', completed: true },
  ];
  const result = await logic.clearCompleted(todos, async (id) => {
    if (id === 1) throw Object.assign(new Error('todo not found'), { status: 404 });
  });
  assert.deepEqual(result, { total: 2, failed: 0 });
});

test('clearCompleted counts an error without a status as a failure', async () => {
  const todos = [{ id: 1, title: 'a', completed: true }];
  const result = await logic.clearCompleted(todos, async () => { throw new Error('network down'); });
  assert.deepEqual(result, { total: 1, failed: 1 });
});

test('clearCompleted counts a synchronous throw as a failure instead of rejecting', async () => {
  const todos = [{ id: 1, title: 'a', completed: true }];
  const result = await logic.clearCompleted(todos, () => { throw new Error('boom'); });
  assert.deepEqual(result, { total: 1, failed: 1 });
});
