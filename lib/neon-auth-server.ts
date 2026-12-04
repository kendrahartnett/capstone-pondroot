import 'server-only';
import {createNeonAuth} from '@neon/auth/next/server';

export const neonAuthConfigured=()=>Boolean(process.env.NEON_AUTH_BASE_URL&&process.env.NEON_AUTH_COOKIE_SECRET);
export const neonAuth=createNeonAuth({
 baseUrl:process.env.NEON_AUTH_BASE_URL||'https://unconfigured.invalid/auth',
 cookies:{secret:process.env.NEON_AUTH_COOKIE_SECRET||'disabled-managed-auth-placeholder-not-used'},
});
