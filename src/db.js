const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const SCHEMA = path.join(__dirname, '..', 'db', 'schema.sql');
const DEFAULT_DB = path.join(__dirname, '..', 'data', 'todos.db');

function createRepository(file = process.env.DB_PATH || DEFAULT_DB) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(fs.readFileSync(SCHEMA, 'utf8'));

  const toTodo = (row) => row && { ...row, completed: row.completed === 1 };

  const repo = {
    list: () => db.prepare('SELECT * FROM todos ORDER BY id DESC').all().map(toTodo),
    create: (title) =>
      toTodo(db.prepare('INSERT INTO todos (title) VALUES (?) RETURNING *').get(title)),
    // Updates only the fields that are provided, in one statement, so a request can't be half applied.
    update: (id, { title, completed } = {}) =>
      toTodo(
        db.prepare(
          'UPDATE todos SET title = COALESCE(?, title), completed = COALESCE(?, completed) WHERE id = ? RETURNING *',
        ).get(
          title === undefined ? null : title,
          completed === undefined ? null : (completed ? 1 : 0),
          id,
        ),
      ),
    setCompleted: (id, completed) => repo.update(id, { completed }),
    remove: (id) => db.prepare('DELETE FROM todos WHERE id = ?').run(id).changes > 0,
    close: () => db.close(),
  };

  return repo;
}

module.exports = { createRepository };
