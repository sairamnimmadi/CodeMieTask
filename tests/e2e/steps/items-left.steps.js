const { expect } = require('@playwright/test');
const { createBdd } = require('playwright-bdd');
const { test } = require('../fixtures');

const { Then } = createBdd(test);

Then('the page shows {string}', async ({ page }, text) => {
  await expect(page.locator('#count')).toHaveText(text);
});
