// Shared fixtures for the Gherkin step definitions.
// `world` holds per-scenario state (a fresh object for every scenario).
const { test: base, createBdd } = require('playwright-bdd');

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

const { Given, When, Then } = createBdd(test);

module.exports = { test, Given, When, Then };
