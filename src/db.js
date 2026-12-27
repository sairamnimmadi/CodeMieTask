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

  return {
    list: () => db.prepare('SELECT * FROM todos ORDER BY id DESC').all().map(toTodo),
    create: (title) =>
      toTodo(db.prepare('INSERT INTO todos (title) VALUES (?) RETURNING *').get(title)),
    setCompleted: (id, completed) =>
      toTodo(
        db.prepare('UPDATE todos SET completed = ? WHERE id = ? RETURNING *')
          .get(completed ? 1 : 0, id),
      ),
    remove: (id) => db.prepare('DELETE FROM todos WHERE id = ?').run(id).changes > 0,
    close: () => db.close(),
  };
}

module.exports = { createRepository };
