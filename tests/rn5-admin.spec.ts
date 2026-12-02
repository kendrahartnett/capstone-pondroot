import { expect, test } from '@playwright/test';

test('signed-out visitors cannot see the private admin dashboard', async ({ page }) => {
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Administrator access' })).toBeVisible();
  await expect(page.locator('.admin-notice')).toContainText(/Please sign in with your administrator account\.|Administrator access is not configured in this environment\./);
  await expect(page.getByRole('heading', { name: 'Your private workspace' })).toHaveCount(0);
});

test('admin sign-in is branded and has no public registration link', async ({ page }) => {
  await page.goto('/admin/login');
  await expect(page.getByRole('heading', { name: 'Welcome back.' })).toBeVisible();
  await expect(page.getByText('This area is for authorized Pondroot administrators.')).toBeVisible();
  await expect(page.getByRole('link', { name: /sign up|register/i })).toHaveCount(0);
});
