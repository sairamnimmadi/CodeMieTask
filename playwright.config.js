const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { defineConfig, devices } = require('@playwright/test');
const { defineBddConfig } = require('playwright-bdd');

const port = Number(process.env.E2E_PORT ?? 3100);

// The app runs on a throw-away database, never on data/todos.db. The path is stored in the
// environment so that the worker processes see the same value as the main process.
// realpathSync keeps the path identical to os.tmpdir() checks in global-teardown.js.
process.env.E2E_DB_PATH ??= path.join(
  fs.realpathSync(os.tmpdir()),
  `todo-e2e-${process.pid}-${Date.now()}`,
  'todos.db',
);

// `steps` lists the step files AND the fixtures file, so the generated specs use the
// extended `test` from tests/e2e/fixtures.js.
const testDir = defineBddConfig({
  features: 'tests/e2e/features/*.feature',
  steps: ['tests/e2e/steps/*.js', 'tests/e2e/fixtures.js'],
});

module.exports = defineConfig({
  testDir,
  // All scenarios share one app and one database, so they run one after another.
  fullyParallel: false,
  workers: 1,
  // No retries: a failing scenario must show as failed.
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  globalTeardown: require.resolve('./tests/e2e/global-teardown.js'),
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node src/server.js',
    url: `http://127.0.0.1:${port}/api/todos`,
    // Never reuse a server that is already running: it could be using the real database.
    reuseExistingServer: false,
    timeout: 30_000,
    env: {
      PORT: String(port),
      DB_PATH: process.env.E2E_DB_PATH,
    },
  },
});
