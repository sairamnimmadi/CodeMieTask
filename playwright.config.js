const os = require('node:os');
const path = require('node:path');
const { defineConfig, devices } = require('@playwright/test');
const { defineBddConfig } = require('playwright-bdd');

// The app under test runs on its own port and its own throw-away database.
// It never uses data/todos.db. Override with E2E_PORT or E2E_DB_PATH if needed.
const PORT = Number(process.env.E2E_PORT ?? 3100);
const DB_PATH = process.env.E2E_DB_PATH
  ?? path.join(os.tmpdir(), 'todo-app-e2e', `todos-${PORT}.db`);

if (path.resolve(DB_PATH) === path.resolve(__dirname, 'data', 'todos.db')) {
  throw new Error('E2E_DB_PATH must not point at data/todos.db');
}

const testDir = defineBddConfig({
  features: 'tests/e2e/features/*.feature',
  steps: ['tests/e2e/fixtures.js', 'tests/e2e/steps/*.js'],
});

module.exports = defineConfig({
  testDir,
  // All scenarios share one database, so they run one at a time.
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node src/server.js',
    url: `http://127.0.0.1:${PORT}/api/todos`,
    // Never reuse a running server: it could be using a real database.
    reuseExistingServer: false,
    timeout: 30_000,
    env: { PORT: String(PORT), DB_PATH },
  },
});
