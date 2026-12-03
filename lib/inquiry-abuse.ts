import 'server-only';
import {clientHash} from './client-hash';

export function turnstileEnabled(){return !!process.env.TURNSTILE_SITE_KEY && !!process.env.TURNSTILE_SECRET_KEY;}

export async function verifyTurnstile(token: string): Promise<boolean> {
  if (!turnstileEnabled()) return true;
  if (!token) return false;
  try {
    const body = new URLSearchParams({secret:process.env.TURNSTILE_SECRET_KEY!,response:token});
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{
      method:'POST',body,signal:AbortSignal.timeout(5000),cache:'no-store'
    });
    if (!response.ok) return false;
    const result:unknown = await response.json();
    return !!result && typeof result==='object' && 'success' in result && result.success===true;
  } catch { return false; }
}

export {clientHash};
