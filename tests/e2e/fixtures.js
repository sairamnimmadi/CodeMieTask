// Shared fixtures for the Gherkin step definitions.
// `world` holds per-scenario state (a fresh object for every scenario).
// Each step file calls createBdd(test) itself, so playwright-bdd can find the custom `test`.
const { test: base } = require('playwright-bdd');

const test = base.extend({
  world: async ({}, use) => {
    await use({
      total: 0,
      completed: 0,
      markedTitle: null,
      dialogMessage: null,
      deleteRequests: 0,
      deleteFailuresLeft: 0,
      failuresInjected: 0,
    });
  },
});

module.exports = { test };