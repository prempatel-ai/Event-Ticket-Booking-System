import { expect, test } from '@playwright/test';

test('capture header, auth, and skeleton screenshots into docs/screenshots', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: /Events/ })).toBeVisible();
  await page.screenshot({ path: '../docs/screenshots/home-desktop-1440.png', fullPage: true });

  await page.goto('/login');
  await expect(page.getByRole('heading', { level: 1, name: 'Welcome back' })).toBeVisible();
  await page.screenshot({ path: '../docs/screenshots/login-desktop-1440.png', fullPage: true });

  await page.goto('/register');
  await expect(page.getByRole('heading', { level: 1, name: 'Create your account' })).toBeVisible();
  await page.screenshot({ path: '../docs/screenshots/register-desktop-1440.png', fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: /Events/ })).toBeVisible();
  await page.screenshot({ path: '../docs/screenshots/home-mobile-390.png', fullPage: true });
});
