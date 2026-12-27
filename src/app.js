const path = require('node:path');
const express = require('express');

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
    const { completed } = req.body ?? {};
    if (typeof completed !== 'boolean') {
      return res.status(400).json({ error: 'completed must be true or false' });
    }
    const todo = repo.setCompleted(Number(req.params.id) || 0, completed);
    if (!todo) return res.status(404).json({ error: 'todo not found' });
    res.json(todo);
  });

  app.delete('/api/todos/:id', (req, res) => {
    if (!repo.remove(Number(req.params.id) || 0)) {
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
