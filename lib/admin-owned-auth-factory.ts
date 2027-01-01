import { betterAuth } from 'better-auth';
import { twoFactor } from 'better-auth/plugins';

type Options = {
  database: Parameters<typeof betterAuth>[0]['database'];
  secret: string;
  baseURL: string;
  production: boolean;
  allowBootstrapSignup?: boolean;
};

// Contains no environment reads or credentials; runtime secrets stay in the server module.
export function createOwnedAdminAuth(options: Options) {
  return betterAuth({
    appName: 'Pondroot Admin',
    database: options.database,
    secret: options.secret,
    baseURL: options.baseURL,
    basePath: '/api/admin-auth',
    trustedOrigins: [options.baseURL],
    advanced: { cookiePrefix: 'pondroot-admin' },
    emailAndPassword: {
      enabled: true,
      disableSignUp: !options.allowBootstrapSignup,
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    plugins: [twoFactor()],
    rateLimit: { enabled: true, window: 60, max: 10, storage: options.production ? 'database' : 'memory' },
    session: { expiresIn: 60 * 60 * 8, updateAge: 60 * 30 },
  });
}
