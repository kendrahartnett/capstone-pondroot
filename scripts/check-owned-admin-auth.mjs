import { createHmac } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { getMigrations } from 'better-auth/db/migration';
import { createOwnedAdminAuth } from '../lib/admin-owned-auth-factory.ts';

// Synthetic, in-memory check. No Pondroot database, email service, or paid API is used.
const baseURL = 'http://localhost:3000';
const database = new DatabaseSync(':memory:');
const options = { database, secret: 'synthetic-test-secret-of-at-least-thirty-two-characters', baseURL, production: false };
const bootstrap = createOwnedAdminAuth({ ...options, allowBootstrapSignup: true });
await (await getMigrations(bootstrap.options)).runMigrations();
const runtime = createOwnedAdminAuth(options);

let cookie = '';
async function post(auth, path, body) {
  const response = await auth.handler(new Request(`${baseURL}/api/admin-auth/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: baseURL, cookie },
    body: JSON.stringify(body),
  }));
  const issued = response.headers.getSetCookie().map(value => value.split(';', 1)[0]);
  if (issued.length) cookie = issued.join('; ');
  return { status: response.status, data: await response.json() };
}

const email = 'admin-synthetic@example.invalid';
const password = 'synthetic-password-12345';
const created = await post(bootstrap, 'sign-up/email', { email, password, name: 'Synthetic Admin' });
if (created.status !== 200) throw new Error(`Bootstrap failed: ${created.status}`);
const blockedSignup = await post(runtime, 'sign-up/email', { email: 'visitor@example.invalid', password, name: 'Visitor' });
if (blockedSignup.status !== 400 || blockedSignup.data.code !== 'EMAIL_PASSWORD_SIGN_UP_DISABLED') throw new Error('Runtime signup is not blocked');

const enabled = await post(runtime, 'two-factor/enable', { password, method: 'totp' });
if (enabled.status !== 200 || !enabled.data.totpURI || !enabled.data.backupCodes?.length) throw new Error(`TOTP setup failed: ${enabled.status}`);

function totp(secret) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = 0, value = 0;
  const bytes = [];
  for (const character of secret.toUpperCase().replace(/=+$/, '')) {
    value = (value << 5) | alphabet.indexOf(character);
    bits += 5;
    if (bits >= 8) { bytes.push((value >>> (bits -= 8)) & 255); }
  }
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const digest = createHmac('sha1', Buffer.from(bytes)).update(counter).digest();
  const offset = digest[19] & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(6, '0');
}

const code = totp(new URL(enabled.data.totpURI).searchParams.get('secret'));
const verified = await post(runtime, 'two-factor/verify-totp', { code, trustDevice: false });
if (verified.status !== 200) throw new Error(`TOTP verification failed: ${verified.status}`);

const session = await runtime.handler(new Request(`${baseURL}/api/admin-auth/get-session`, { headers: { origin: baseURL, cookie } }));
const current = await session.json();
if (session.status !== 200 || current?.user?.twoFactorEnabled !== true) throw new Error('Verified MFA session not available');

await post(runtime, 'sign-out', {});
cookie = '';
const passwordStep = await post(runtime, 'sign-in/email', { email, password });
if (passwordStep.status !== 200 || passwordStep.data.twoFactorRedirect !== true) throw new Error('Password sign-in did not require MFA');
const secondFactor = await post(runtime, 'two-factor/verify-totp', { code: totp(new URL(enabled.data.totpURI).searchParams.get('secret')), trustDevice: false });
if (secondFactor.status !== 200) throw new Error('Second-factor sign-in failed');

console.log('PASS: runtime signup denied; authenticator enrollment, enforced challenge, and verified session worked with synthetic in-memory data.');
