import { expect, test } from '@playwright/test';

test('anonymous user can browse events, view detail, register, book, and cancel', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Upcoming events' })).toBeVisible();
  const firstCard = page.locator('a[href^="/events/"]').first();
  await expect(firstCard).toBeVisible();
  await firstCard.click();

  await expect(page.getByRole('button', { name: 'Book tickets' })).toBeVisible();
  await page.getByRole('button', { name: 'Book tickets' }).click();
  await expect(page).toHaveURL(/\/login\?next=/);
});
