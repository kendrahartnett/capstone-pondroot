import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('About in the main navigation opens the story slides', async ({ page }) => {
  await page.goto('/');
  const about = page.getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'About', exact: true });
  await expect(about).toHaveAttribute('href', '/shanelle-story');
  await expect(page.getByRole('contentinfo').locator('a[href="/about"]')).toHaveCount(0);
  await about.click();
  await expect(page).toHaveURL(/\/shanelle-story$/);
  await expect(page.getByRole('link', { name: 'Next', exact: true }))
    .toHaveAttribute('href', '/shanelle-story2');
});

test('About Pondroot describes the future network honestly and accessibly', async ({ page }) => {
  await page.goto('/about');
  await expect(page.getByRole('heading', { name: 'Your experience matters.' })).toBeVisible();
  await expect(page.getByText('Public partner connections and introductions are future steps', { exact: false })).toBeVisible();
  expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([]);
});

test('About Pondroot has Spanish content and narrow reflow', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/about');
  await page.getByRole('button', { name: 'Español' }).click();
  await expect(page.getByRole('navigation', { name: 'Navegación principal' })
    .getByRole('link', { name: 'Acerca de', exact: true })).toHaveAttribute('href', '/shanelle-story');
  await expect(page.getByRole('heading', { name: 'Tu experiencia importa.' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
