type Environment = Record<string, string | undefined>;

// These gates are separate from MFA, Pondroot membership, and database grants.
// They keep a deployment closed until the production release checklist is complete.
export function adminAuthProvider(env: Environment): 'clerk' | 'owned' {
  return env.PONDROOT_ADMIN_AUTH_PROVIDER === 'owned' ? 'owned' : 'clerk';
}

export function adminAuthConfigured(env: Environment): boolean {
  const production = env.NODE_ENV === 'production';
  const preview = production && env.VERCEL_ENV === 'preview';
  if (preview && env.PONDROOT_ADMIN_PREVIEW_ENABLED !== 'true') return false;
  if (production && !preview && env.PONDROOT_ADMIN_PRODUCTION_ENABLED !== 'true') return false;
  if (adminAuthProvider(env) === 'owned') {
    return Boolean(
      env.ADMIN_AUTH_SECRET && env.ADMIN_AUTH_SECRET.length >= 32
      && env.ADMIN_AUTH_URL?.startsWith(production ? 'https://' : 'http://localhost:')
      && (!production || env.ADMIN_AUTH_DATABASE_URL)
    );
  }
  const prefix = production && !preview ? 'live' : 'test';
  return Boolean(
    env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith(`pk_${prefix}_`)
    && env.CLERK_SECRET_KEY?.startsWith(`sk_${prefix}_`)
  );
}

export function inquiryIntakeConfigured(env: Environment, category: 'PARTNER' | 'SUPPORT' | 'CONTACT'): boolean {
  if (env.NODE_ENV === 'production' && env.PONDROOT_INTAKE_PRODUCTION_ENABLED !== 'true') return false;
  return (category === 'CONTACT' ? env.PONDROOT_CONTACT_INQUIRY_ENABLED !== 'false' : env[`PONDROOT_${category}_INQUIRY_ENABLED`] === 'true')
    && Boolean(env.NETWORK_INTAKE_DATABASE_URL);
}

export function contactNotificationConfigured(env: Environment): boolean {
  return Boolean(env.RESEND_API_KEY&&env.CONTACT_FROM_EMAIL&&env.CONTACT_TO_EMAIL);
}
