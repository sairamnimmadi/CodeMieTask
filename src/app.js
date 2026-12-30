const path = require('node:path');
const express = require('express');

// Accepts only a positive integer written in plain digits (no sign, decimal, exponent or leading zero).
function parseId(raw) {
  if (typeof raw !== 'string' || !/^[1-9][0-9]*$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}

function createApp(repo) {
  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.get('/api/todos', (req, res) => res.json(repo.list()));

  app.post('/api/todos', (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    if (!title || title.length > 200) {
      return res.status(400).json({ error: 'title must be 1-200 characters' });
    }
    res.status(201).json(repo.create(title));
  });

  app.patch('/api/todos/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: 'invalid id' });
    const body = req.body;
    const isObject = body !== null && typeof body === 'object' && !Array.isArray(body);
    const hasTitle = isObject && Object.hasOwn(body, 'title');
    const hasCompleted = isObject && Object.hasOwn(body, 'completed');
    if (!hasTitle && !hasCompleted) {
      return res.status(400).json({ error: 'title or completed is required' });
    }

    // Validate every provided field before touching the database, so one bad field rejects the whole request.
    const changes = {};
    if (hasTitle) {
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      if (!title || title.length > 200) {
        return res.status(400).json({ error: 'title must be 1-200 characters' });
      }
      changes.title = title;
    }
    if (hasCompleted) {
      if (typeof body.completed !== 'boolean') {
        return res.status(400).json({ error: 'completed must be true or false' });
      }
      changes.completed = body.completed;
    }
    const todo = repo.update(id, changes);
    if (!todo) return res.status(404).json({ error: 'todo not found' });
    res.json(todo);
  });

  app.delete('/api/todos/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ error: 'invalid id' });
    if (!repo.remove(id)) {
      return res.status(404).json({ error: 'todo not found' });
    }
    res.status(204).end();
  });

  app.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status === 500) console.error(err);
    res.status(status).json({ error: status === 500 ? 'internal error' : 'invalid request' });
  });

  return app;
}

module.exports = { createApp };
