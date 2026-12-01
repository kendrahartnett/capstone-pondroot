type Environment = Record<string, string | undefined>;

// These gates are separate from Clerk MFA, Pondroot membership, and database grants.
// They keep a deployment closed until the production release checklist is complete.
export function adminAuthConfigured(env: Environment): boolean {
  const production = env.NODE_ENV === 'production';
  const preview = production && env.VERCEL_ENV === 'preview';
  if (preview && env.PONDROOT_ADMIN_PREVIEW_ENABLED !== 'true') return false;
  if (production && !preview && env.PONDROOT_ADMIN_PRODUCTION_ENABLED !== 'true') return false;
  const prefix = production && !preview ? 'live' : 'test';
  return Boolean(
    env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith(`pk_${prefix}_`)
    && env.CLERK_SECRET_KEY?.startsWith(`sk_${prefix}_`)
  );
}

export function inquiryIntakeConfigured(env: Environment, category: 'PARTNER' | 'SUPPORT' | 'CONTACT'): boolean {
  if (env.NODE_ENV === 'production' && env.PONDROOT_INTAKE_PRODUCTION_ENABLED !== 'true') return false;
  return env[`PONDROOT_${category}_INQUIRY_ENABLED`] === 'true'
    && Boolean(env.NETWORK_INTAKE_DATABASE_URL);
}

export function contactNotificationConfigured(env: Environment): boolean {
  const production=env.NODE_ENV==='production';
  const notificationUrl=env.NETWORK_NOTIFICATION_DATABASE_URL||(!production?env.NETWORK_DATABASE_URL:undefined);
  return Boolean(env.RESEND_API_KEY&&env.CONTACT_FROM_EMAIL&&env.CONTACT_TO_EMAIL&&notificationUrl&&(!production||env.CRON_SECRET));
}
