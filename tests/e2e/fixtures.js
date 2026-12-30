// Shared Playwright fixtures and the playwright-bdd step registrars.
// This file is also listed in the `steps` option of playwright.config.js, so the
// generated specs load the same extended `test` that the step files use.
const base = require('@playwright/test');
const { createBdd } = require('playwright-bdd');

const test = base.test.extend({
  // Runs before every scenario. The app under test uses one temporary database for the
  // whole run, so each scenario starts from an empty list and never depends on another.
  cleanTodos: [
    async ({ request }, use) => {
      const list = await request.get('/api/todos');
      base.expect(list.status()).toBe(200);
      for (const todo of await list.json()) {
        const removed = await request.delete(`/api/todos/${todo.id}`);
        base.expect(removed.status()).toBe(204);
      }
      await use();
    },
    { auto: true },
  ],

  // Per-scenario scratch space shared between steps (last created todo, last API response).
  world: async ({}, use) => {
    await use({ todo: null, response: null });
  },
});

const { Given, When, Then } = createBdd(test);

module.exports = { test, expect: base.expect, Given, When, Then };
