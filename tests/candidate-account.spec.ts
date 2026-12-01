import { expect, test } from '@playwright/test';
import { candidateAuthConfigured } from '../lib/candidate-auth';

test('candidate auth stays off in production and needs an explicit local secret', () => {
  const local = { NODE_ENV: 'development', CANDIDATE_AUTH_ENABLED: 'true', BETTER_AUTH_SECRET: 'a'.repeat(32) } as NodeJS.ProcessEnv;
  expect(candidateAuthConfigured(local)).toBe(true);
  expect(candidateAuthConfigured({ ...local, NODE_ENV: 'production' })).toBe(false);
  expect(candidateAuthConfigured({ ...local, BETTER_AUTH_SECRET: '' })).toBe(false);
});

test('candidate creates an account, signs out, and signs back in without saving a résumé', async ({ page }) => {
  const email = `synthetic-${crypto.randomUUID()}@example.test`;
  const password = `Local test password ${crypto.randomUUID()}`;
  await page.goto('/account');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Name').fill('Synthetic Candidate');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'You are signed in.' })).toBeVisible();
  await expect(page.getByText('Signing in does not save or share it.')).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in to Pondroot' })).toBeVisible();
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'You are signed in.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Continue as a guest' })).toBeVisible();
});
