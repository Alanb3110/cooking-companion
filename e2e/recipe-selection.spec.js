import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

test('late recipe responses cannot change the selected meal, its shopping list or its saved URL', async ({ page }) => {
  await page.goto('/');
  const riceUrl = '**/recipes/egg-fried-rice.json';
  let releaseRice;
  const gate = new Promise(resolve => { releaseRice = resolve; });
  await page.route(riceUrl, async route => {
    await gate;
    await route.continue();
  });
  const riceRequest = page.waitForRequest(riceUrl);
  await page.getByRole('button', { name: /Egg Fried Rice/i }).click();
  await riceRequest;
  await page.getByRole('button', { name: /Pork Belly Burnt Ends/i }).click();
  await expect(page.locator('#recipeTitle')).toContainText('Pork Belly Burnt Ends');
  const riceResponse = page.waitForResponse(riceUrl);
  releaseRice();
  await (await riceResponse).finished();
  await page.locator('#servingsPlusBtn').click();
  await expect(page.locator('#recipeTitle')).toContainText('Pork Belly Burnt Ends');
  await expect(page.locator('#recipeHeroImage')).toHaveAttribute('src', /pork-belly/);
  await expect(page.locator('#ingredientsHeading')).toHaveText('Pour 5 personnes');
  await expect(page.locator('#shoppingList')).toContainText(/porc/i);
  await page.locator('#startCookBtn').click();
  await expect(page.locator('#cookTitle')).toContainText('Pork Belly Burnt Ends');
  const cook = await page.evaluate(() => JSON.parse(localStorage.getItem('woodfire-companion-v1')));
  expect(cook.recipeId).toBe('pork-belly-burnt-ends-meal');
  expect(cook.activeRecipeUrl).toBe('./recipes/pork-belly-burnt-ends.json');
  expect(cook.servings).toBe(5);
});
