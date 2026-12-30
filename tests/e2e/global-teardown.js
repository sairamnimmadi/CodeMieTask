// Removes the temporary database directory that playwright.config.js chose for this run.
// It only deletes a directory it created itself (name starts with "todo-e2e-" under the OS
// temp dir), so a database path supplied through E2E_DB_PATH elsewhere is never touched.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

module.exports = async () => {
  const dbPath = process.env.E2E_DB_PATH;
  if (!dbPath) return;
  const dir = path.dirname(dbPath);
  const isOurs = path.dirname(dir) === fs.realpathSync(os.tmpdir()) && path.basename(dir).startsWith('todo-e2e-');
  if (!isOurs) return;
  try {
    fs.rmSync(dir, { recursive: true, force: true });
  } catch (err) {
    // The server may still hold the file open on some platforms. The OS cleans the temp dir later.
    console.warn(`Could not remove ${dir}: ${err.message}`);
  }
};
