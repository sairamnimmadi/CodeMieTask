const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { createRepository } = require('../src/db');

test('update changes only the fields that are provided', () => {
  const repo = createRepository(':memory:');
  try {
    const todo = repo.create('Buy mlik');

    const renamed = repo.update(todo.id, { title: 'Buy milk' });
    assert.equal(renamed.title, 'Buy milk');
    assert.equal(renamed.completed, false);

    const done = repo.update(todo.id, { completed: true });
    assert.equal(done.title, 'Buy milk');
    assert.equal(done.completed, true);

    const both = repo.update(todo.id, { title: 'Buy bread', completed: false });
    assert.equal(both.title, 'Buy bread');
    assert.equal(both.completed, false);
  } finally {
    repo.close();
  }
});

test('update returns undefined for an unknown id and setCompleted still works', () => {
  const repo = createRepository(':memory:');
  try {
    assert.equal(repo.update(999, { title: 'Nope' }), undefined);

    const todo = repo.create('Keep');
    assert.equal(repo.setCompleted(todo.id, true).completed, true);
    assert.equal(repo.setCompleted(todo.id, false).completed, false);
  } finally {
    repo.close();
  }
});

test('an existing database file keeps its rows and supports update', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'todo-legacy-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'todos.db');

  // Build the file the way an earlier version of the app would have left it.
  const legacy = new DatabaseSync(file);
  legacy.exec(`
    CREATE TABLE todos (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      title      TEXT    NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
      completed  INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1)),
      created_at TEXT    NOT NULL DEFAULT (datetime('now'))
    );
    INSERT INTO todos (title, completed, created_at) VALUES ('Old open task', 0, '2024-01-02 03:04:05');
    INSERT INTO todos (title, completed, created_at) VALUES ('Old done task', 1, '2024-01-03 04:05:06');
  `);
  legacy.close();

  const repo = createRepository(file);
  try {
    const rows = repo.list();
    assert.deepEqual(
      rows.map((r) => [r.id, r.title, r.completed, r.created_at]),
      [
        [2, 'Old done task', true, '2024-01-03 04:05:06'],
        [1, 'Old open task', false, '2024-01-02 03:04:05'],
      ],
    );

    const edited = repo.update(1, { title: 'Renamed old task' });
    assert.equal(edited.title, 'Renamed old task');
    assert.equal(edited.completed, false);
    assert.equal(edited.created_at, '2024-01-02 03:04:05');

    assert.equal(repo.list().length, 2);
  } finally {
    repo.close();
  }
});
