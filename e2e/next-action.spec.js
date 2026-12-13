import { expect, test } from '@playwright/test';

test('a late egg check precedes the vegetables and can be delayed for parallel sauce work', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 13, 19, 43));
  await page.goto('/');
  await page.getByRole('button', { name: /Egg Fried Rice/i }).click();
  await page.locator('#startCookBtn').click();
  await page.locator('[data-task-id="scramble-eggs"] .task-check').click();
  await page.clock.setFixedTime(new Date(2026, 11, 13, 19, 49));
  await page.reload();
  await expect(page.locator('#nextTaskName')).toContainText('Vérifier la fin');
  await expect(page.locator('#nextTaskCountdown')).toContainText('Œufs');
  await expect(page.locator('[data-task-id="saute-veg"] .task-title')).toContainText('En attente');
  await page.locator('[data-shift="10"]').click();
  await expect(page.locator('#nextTaskName')).toContainText('Préparer la sauce');
  await page.locator('[data-task-id="scramble-eggs"] .task-check').click();
  await expect(page.locator('#nextTaskName')).toContainText('Sauter les légumes');
});
