import { expect, test } from '@playwright/test';
import { adminAuthConfigured, contactNotificationConfigured, inquiryIntakeConfigured } from '../lib/rn5-release';

const development = {
  NODE_ENV: 'development',
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_test_example',
  CLERK_SECRET_KEY: 'sk_test_example',
  NETWORK_INTAKE_DATABASE_URL: 'placeholder',
};

test('production admin stays closed without explicit activation and matching live keys', () => {
  const production = { ...development, NODE_ENV: 'production', NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_live_example', CLERK_SECRET_KEY: 'sk_live_example' };
  expect(adminAuthConfigured(production)).toBe(false);
  expect(adminAuthConfigured({ ...production, PONDROOT_ADMIN_PRODUCTION_ENABLED: 'true', CLERK_SECRET_KEY: 'sk_test_example' })).toBe(false);
  expect(adminAuthConfigured({ ...production, PONDROOT_ADMIN_PRODUCTION_ENABLED: 'true' })).toBe(true);
});

test('Vercel Preview can use development keys only with its separate switch', () => {
  const preview = { ...development, NODE_ENV: 'production', VERCEL_ENV: 'preview' };
  expect(adminAuthConfigured(preview)).toBe(false);
  expect(adminAuthConfigured({ ...preview, PONDROOT_ADMIN_PREVIEW_ENABLED: 'true' })).toBe(true);
  expect(adminAuthConfigured({ ...preview, PONDROOT_ADMIN_PRODUCTION_ENABLED: 'true' })).toBe(false);
  expect(adminAuthConfigured({ ...preview, PONDROOT_ADMIN_PREVIEW_ENABLED: 'true', CLERK_SECRET_KEY: 'sk_live_example' })).toBe(false);
});

test('production intake needs its own activation, category switch and restricted URL', () => {
  const production = { ...development, NODE_ENV: 'production', PONDROOT_PARTNER_INQUIRY_ENABLED: 'true' };
  expect(inquiryIntakeConfigured(production, 'PARTNER')).toBe(false);
  expect(inquiryIntakeConfigured({ ...production, PONDROOT_INTAKE_PRODUCTION_ENABLED: 'true' }, 'PARTNER')).toBe(true);
  expect(inquiryIntakeConfigured({ ...production, PONDROOT_INTAKE_PRODUCTION_ENABLED: 'true', NETWORK_INTAKE_DATABASE_URL: '' }, 'PARTNER')).toBe(false);
  expect(inquiryIntakeConfigured({ ...production, PONDROOT_INTAKE_PRODUCTION_ENABLED: 'true' }, 'SUPPORT')).toBe(false);
});

test('development uses only test keys and does not need production activation', () => {
  expect(adminAuthConfigured(development)).toBe(true);
  expect(adminAuthConfigured({ ...development, CLERK_SECRET_KEY: 'sk_live_example' })).toBe(false);
  expect(inquiryIntakeConfigured({ ...development, PONDROOT_PARTNER_INQUIRY_ENABLED: 'true' }, 'PARTNER')).toBe(true);
});

test('contact notifications require the Resend key and both addresses', () => {
  const configured={NODE_ENV:'development',RESEND_API_KEY:'re_test',CONTACT_FROM_EMAIL:'Pondroot <contact@example.test>',CONTACT_TO_EMAIL:'owner@example.test',NETWORK_DATABASE_URL:'postgresql://restricted'};
  expect(contactNotificationConfigured(configured)).toBe(true);
  expect(contactNotificationConfigured({...configured,CONTACT_TO_EMAIL:''})).toBe(false);
  expect(contactNotificationConfigured({...configured,NODE_ENV:'production'})).toBe(false);
  expect(contactNotificationConfigured({...configured,NODE_ENV:'production',NETWORK_NOTIFICATION_DATABASE_URL:'postgresql://notification',CRON_SECRET:'secret'})).toBe(true);
});
