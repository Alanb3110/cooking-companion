import { expect, test } from '@playwright/test';

test('a second tab cannot erase a start and timestamp corrections keep the card open', async ({ context, page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Egg Fried Rice/i }).click();
  await page.locator('#startCookBtn').click();
  const card = '.task-card[data-task-id="scramble-eggs"]';
  await expect(page.locator(card)).toBeVisible();

  const other = await context.newPage();
  await other.goto('/');
  await expect(other.locator(card)).toBeVisible();
  await page.locator(card + ' .task-check').click();
  await expect(page.locator(card)).toHaveClass(/active/);
  const readCook = () => page.evaluate(() => JSON.parse(localStorage.getItem('woodfire-companion-v1')));
  const started = (await readCook()).started;
  await other.locator('#cookHomeBtn').click();
  expect((await readCook()).started).toEqual(started);
  await other.locator('#resumeCookBtn').click();
  await expect(other.locator(card)).toHaveClass(/active/);

  await page.locator(card + ' .task-details-btn').click();
  const field = page.locator(card + ' input[type="datetime-local"]');
  const corrected = (await field.inputValue()).slice(0, 11) + '00:01';
  await field.fill(corrected);
  await page.locator(card).getByRole('button', { name: 'Enregistrer les heures' }).click();
  await expect(page.locator(card)).toHaveClass(/open/);
  await expect(field).toHaveValue(corrected);
  const expected = await page.evaluate(time => new Date(time).toISOString(), corrected);
  expect((await readCook()).started['scramble-eggs']).toBe(expected);
  await other.locator(card + ' .task-check').click();
  await expect(other.locator('#appError')).toContainText('autre onglet');
  expect((await readCook()).started['scramble-eggs']).toBe(expected);
  await other.getByRole('button', { name: 'Recharger la cuisson' }).click();
  await expect(other.locator(card)).toHaveClass(/active/);
});
