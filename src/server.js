const { createApp } = require('./app');
const { createRepository } = require('./db');

const port = Number(process.env.PORT ?? 3000);
const server = createApp(createRepository()).listen(port, '127.0.0.1', (err) => {
  if (err) throw err;
  console.log(`To-Do app running at http://localhost:${server.address().port}`);
});
