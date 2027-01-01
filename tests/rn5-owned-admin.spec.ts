import { expect, test } from '@playwright/test';
import { createHmac } from 'node:crypto';
import { adminAuthConfigured, adminAuthProvider } from '../lib/rn5-release';

function syntheticTotp(secret: string) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = 0, value = 0;
  const bytes: number[] = [];
  for (const character of secret.toUpperCase().replace(/=+$/, '')) {
    value = (value << 5) | alphabet.indexOf(character);
    bits += 5;
    if (bits >= 8) bytes.push((value >>> (bits -= 8)) & 255);
  }
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const digest = createHmac('sha1', Buffer.from(bytes)).update(counter).digest();
  return String((digest.readUInt32BE(digest[19] & 15) & 0x7fffffff) % 1000000).padStart(6, '0');
}

test('owned admin identity requires a separate secret and stays closed in production without release approval', () => {
  const base = {
    NODE_ENV: 'production',
    VERCEL_ENV: 'production',
    PONDROOT_ADMIN_AUTH_PROVIDER: 'owned',
    ADMIN_AUTH_URL: 'https://pondroot.example',
    ADMIN_AUTH_SECRET: 's'.repeat(32),
    ADMIN_AUTH_DATABASE_URL: 'postgresql://example.invalid/admin',
  };
  expect(adminAuthProvider(base)).toBe('owned');
  expect(adminAuthConfigured(base)).toBe(false);
  expect(adminAuthConfigured({ ...base, PONDROOT_ADMIN_PRODUCTION_ENABLED: 'true', ADMIN_AUTH_DATABASE_URL: '' })).toBe(false);
  expect(adminAuthConfigured({ ...base, PONDROOT_ADMIN_PRODUCTION_ENABLED: 'true', ADMIN_AUTH_SECRET: 'short' })).toBe(false);
  expect(adminAuthConfigured({ ...base, PONDROOT_ADMIN_PRODUCTION_ENABLED: 'true' })).toBe(true);
});

test('the public cannot register through the private admin auth endpoint', async ({ request }) => {
  test.skip(adminAuthProvider(process.env) !== 'owned' || !adminAuthConfigured(process.env), 'Owned administrator authentication is not configured in this environment');
  const response = await request.post('/api/admin-auth/sign-up/email', {
    data: { email: 'visitor@example.invalid', password: 'synthetic-only-password-123', name: 'Visitor' },
  });
  expect(response.status()).toBe(400);
  expect(await response.json()).toMatchObject({ code: 'EMAIL_PASSWORD_SIGN_UP_DISABLED' });
});

test('signed-out requests cannot mutate private inquiries', async ({ request }) => {
  const response = await request.post('/api/admin/inquiries', {
    data: { action: 'decideContact', id: '00000000-0000-4000-8000-000000000001', status: 'closed', reason: 'Synthetic test' },
  });
  expect(response.status()).toBe(403);
});

test('local administrator enrolls in MFA but cannot enter without explicit network membership', async ({ page }) => {
  test.skip(adminAuthProvider(process.env) !== 'owned' || !process.env.ADMIN_TEST_EMAIL || !process.env.ADMIN_TEST_PASSWORD, 'Synthetic owned-auth credential is not configured');
  await page.goto('/admin/login');
  await page.getByLabel('Email').fill(process.env.ADMIN_TEST_EMAIL!);
  await page.getByLabel('Password').fill(process.env.ADMIN_TEST_PASSWORD!);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Set up your authenticator' })).toBeVisible();
  await page.getByLabel('Password').fill(process.env.ADMIN_TEST_PASSWORD!);
  await page.getByRole('button', { name: 'Set up authenticator' }).click();
  await expect(page.getByRole('heading', { name: 'Confirm your authenticator' })).toBeVisible();
  const key = (await page.locator('.admin-auth-secret').textContent())?.trim();
  expect(key).toBeTruthy();
  await page.getByLabel('Authenticator code').fill(syntheticTotp(key!));
  await page.getByRole('button', { name: 'Verify code' }).click();
  await expect(page.getByRole('button', { name: 'I saved my codes — continue' })).toBeVisible();
  await page.getByRole('button', { name: 'I saved my codes — continue' }).click();
  await expect(page.getByRole('heading', { name: 'Administrator access' })).toBeVisible();
  await expect(page.getByText('This account does not have Pondroot administrator access.')).toBeVisible();
});
