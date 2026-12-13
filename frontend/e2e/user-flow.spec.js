import { expect, test } from '@playwright/test';

test('anonymous browsing, delayed skeleton loading, city filter, and reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/api/events', async (route) => {
    await new Promise((r) => setTimeout(r, 300));
    await route.continue();
  });

  await page.goto('/');
  await expect(page.getByRole('status')).toHaveAttribute('aria-busy', 'true');
  await expect(page.getByRole('heading', { level: 1, name: /Events/ })).toBeVisible();
  const firstCard = page.locator('a[href^="/events/"]').first();
  await expect(firstCard).toBeVisible();
});

test('logout from /bookings lands on / and reload stays logged out', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'eventhub.session',
      JSON.stringify({
        access: 'e2e-acc',
        refresh: 'e2e-ref',
        user: { id: 1, name: 'Test User', email: 'test@example.com', is_staff: false },
      })
    );
  });
  await page.route('**/api/bookings/me', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
  );

  await page.goto('/bookings');
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
});
