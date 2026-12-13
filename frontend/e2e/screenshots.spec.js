import { expect, test } from '@playwright/test';

test('capture desktop and mobile home screenshots', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible();
  await page.screenshot({ path: 'e2e/home-desktop.png', fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'e2e/home-mobile.png', fullPage: true });
});
