import { toNextJsHandler } from 'better-auth/next-js';
import { ownedAdminAuth } from '../../../../lib/admin-owned-auth';
import { adminAuthConfigured, adminAuthProvider } from '../../../../lib/rn5-release';

export const runtime = 'nodejs';
const handler = toNextJsHandler(ownedAdminAuth);
const available = () => adminAuthProvider(process.env) === 'owned' && adminAuthConfigured(process.env);

export async function GET(request: Request) {
  return available() ? handler.GET(request) : new Response(null, { status: 404 });
}
export async function POST(request: Request) {
  return available() ? handler.POST(request) : new Response(null, { status: 404 });
}
