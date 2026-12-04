import { betterAuth } from 'better-auth';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { PostgresDialect } from 'kysely';
import { candidatePool } from './candidate-db';
import {candidateEmailDispatch} from './candidate-email-dispatch';

// Candidate identity never uses Clerk's administrator instance or RN5 storage.
export function candidateAuthConfigured(env: NodeJS.ProcessEnv) {
  const base = env.CANDIDATE_AUTH_ENABLED === 'true' && Boolean(env.BETTER_AUTH_SECRET && env.BETTER_AUTH_SECRET.length >= 32 && env.BETTER_AUTH_URL);
  return base && (env.NODE_ENV !== 'production' || Boolean(env.CANDIDATE_DATABASE_URL && (env.CANDIDATE_RESEND_API_KEY || env.RESEND_API_KEY) && (env.CANDIDATE_FROM_EMAIL || env.CONTACT_FROM_EMAIL) && env.BETTER_AUTH_URL?.startsWith('https://')));
}
export function candidateSessionAccepted(emailVerified: boolean, env: NodeJS.ProcessEnv) {
  return env.NODE_ENV !== 'production' || emailVerified;
}

const configured = candidateAuthConfigured(process.env);
const production = process.env.NODE_ENV === 'production';
const directory = join(process.cwd(), 'local-data');
if (configured && !production) mkdirSync(directory, { recursive: true });
const database = configured && process.env.CANDIDATE_DATABASE_URL
  ? { dialect: new PostgresDialect({pool: candidatePool()}), type: 'postgres' as const, schemaName: 'pondroot_candidate' }
  : new DatabaseSync(configured ? join(directory, 'candidate-auth.sqlite') : ':memory:');

async function sendCandidateEmail(to: string, subject: string, url: string) {
  if (!configured || !production) return;
  const dispatch=candidateEmailDispatch.getStore();
  if(dispatch)dispatch.attempted=true;
  const target = new URL(url);
  if (target.origin !== new URL(process.env.BETTER_AUTH_URL!).origin) throw new Error('Invalid candidate email destination');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.CANDIDATE_RESEND_API_KEY || process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.CANDIDATE_FROM_EMAIL || process.env.CONTACT_FROM_EMAIL, to: [to], subject, text: `Open this Pondroot link to continue / Abre este enlace de Pondroot para continuar:\n${url}\n\nIf you did not request this, ignore this message. / Si no solicitaste esto, ignora este mensaje.`, html: candidateEmailHtml(subject,url) }),
    signal: AbortSignal.timeout(10000), cache: 'no-store',
  });
  if (!response.ok) {
    const failure=await response.json().catch(()=>({}));
    console.error('[Pondroot candidate email] rejected',response.status,typeof failure.name==='string'?failure.name:'provider_error');
    throw new Error('Candidate email delivery was not accepted');
  }
  const receipt=await response.json().catch(()=>null);
  if(!receipt?.id)throw new Error('Candidate email receipt missing');
  if(dispatch)dispatch.accepted=true;
}

function candidateEmailHtml(subject:string,url:string){
 const escape=(value:string)=>value.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
 const reset=subject.includes('reset');
 return `<div style="background:#001b14;padding:32px;font-family:Arial,sans-serif;color:#f6f4e9"><div style="max-width:480px;margin:auto"><p style="color:#b4ee21;font-size:28px;font-weight:bold">pondroot</p><h1 style="font-size:24px">${reset?'Reset your password / Restablece tu contraseña':'Verify your email / Verifica tu correo'}</h1><p>Your next chapter starts here. Follow this secure link to continue with Pondroot.</p><p>Tu próximo capítulo empieza aquí. Sigue este enlace seguro para continuar con Pondroot.</p><a href="${escape(url)}" style="display:inline-block;background:#b4ee21;color:#001b14;padding:14px 22px;border-radius:8px;font-weight:bold;text-decoration:none">${reset?'Reset My Password / Restablecer contraseña':'Verify My Email / Verificar mi correo'}</a><p style="font-size:13px;margin-top:24px">If the button does not work, copy this link / Si el botón no funciona, copia este enlace:</p><p style="overflow-wrap:anywhere;font-size:13px">${escape(url)}</p><p style="font-size:13px">If you did not request this, ignore this email. / Si no solicitaste esto, ignora este correo.</p></div></div>`;
}

export const candidateAuth = betterAuth({
  database,
  secret: process.env.BETTER_AUTH_SECRET || 'disabled-candidate-auth-local-only-placeholder',
  baseURL: process.env.BETTER_AUTH_URL || 'http://localhost:3000',
  basePath: '/api/candidate-auth',
  trustedOrigins: [process.env.BETTER_AUTH_URL || 'http://localhost:3000'],
  emailVerification: {
    sendOnSignUp: production,
    sendOnSignIn: production,
    autoSignInAfterVerification: production,
    sendVerificationEmail: async ({ user, url }) => sendCandidateEmail(user.email, 'Pondroot: verify your email / Verifica tu correo', url),
  },
  emailAndPassword: {
    enabled: true, minPasswordLength: 12, maxPasswordLength: 128,
    requireEmailVerification: production,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => sendCandidateEmail(user.email, 'Pondroot: reset your password / Restablece tu contraseña', url),
  },
  user: {
    changeEmail: { enabled: production },
    deleteUser: { enabled: true },
  },
  rateLimit: { enabled: true, window: 60, max: 20, storage: production ? 'database' : 'memory' },
  session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
});
