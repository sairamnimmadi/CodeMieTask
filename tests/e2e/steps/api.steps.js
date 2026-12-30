// API steps for the invalid-id and PATCH-body features. They use Playwright's request
// context, which talks to the same temporary-database server as the browser tests.
const { expect, When, Then } = require('../fixtures');

When('I send PATCH for todo id {string} with completed true', async ({ request, world }, id) => {
  world.response = await request.patch(`/api/todos/${id}`, { data: { completed: true } });
});

When('I send PATCH for todo id {string} with title {string}', async ({ request, world }, id, title) => {
  world.response = await request.patch(`/api/todos/${id}`, { data: { title } });
});

When('I send DELETE for todo id {string}', async ({ request, world }, id) => {
  world.response = await request.delete(`/api/todos/${id}`);
});

When('I send PATCH for the existing task with body:', async ({ request, world }, docString) => {
  expect(world.todo, 'a task must exist before the PATCH').toBeTruthy();
  world.response = await request.patch(`/api/todos/${world.todo.id}`, { data: JSON.parse(docString) });
});

Then('the response status is {int}', async ({ world }, status) => {
  expect(world.response, 'a request must have been sent').toBeTruthy();
  expect(world.response.status()).toBe(status);
});

Then('the response error is {string}', async ({ world }, message) => {
  expect((await world.response.json()).error).toBe(message);
});
