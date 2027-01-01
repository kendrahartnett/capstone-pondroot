'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ownedAdminAuthClient } from '../../../lib/admin-owned-auth-client';
import './owned-login.css';

type Step = 'password' | 'totp' | 'backup' | 'enroll' | 'verify-enrollment' | 'complete';

export default function OwnedAdminLogin() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [manualKey, setManualKey] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    void ownedAdminAuthClient.getSession().then(({ data }) => {
      if (!data?.user) return;
      if (data.user.twoFactorEnabled) router.replace('/admin');
      else setStep('enroll');
    }).catch(() => undefined);
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setBusy(true);
    try {
      if (step === 'password') {
        const result = await ownedAdminAuthClient.signIn.email({ email, password });
        if (result.error) throw new Error('Sign-in failed. Check your details and try again.');
        if (result.data && 'twoFactorRedirect' in result.data && result.data.twoFactorRedirect === true) {
          setPassword('');
          setStep('totp');
        } else {
          setStep('enroll');
        }
      } else if (step === 'enroll') {
        const result = await ownedAdminAuthClient.twoFactor.enable({ password, method: 'totp' });
        if (result.error || !result.data || result.data.method !== 'totp') throw new Error('Authenticator setup could not start. Try again.');
        const uri = new URL(result.data.totpURI);
        setManualKey(uri.searchParams.get('secret') || '');
        setBackupCodes(result.data.backupCodes);
        setPassword('');
        setStep('verify-enrollment');
      } else if (step === 'complete') {
        router.replace('/admin');
        router.refresh();
      } else if (step === 'backup') {
        const result = await ownedAdminAuthClient.twoFactor.verifyBackupCode({ code: code.trim(), trustDevice: false });
        if (result.error) throw new Error('That backup code did not work. Try another unused code.');
        router.replace('/admin');
        router.refresh();
      } else {
        const result = await ownedAdminAuthClient.twoFactor.verifyTotp({ code: code.trim(), trustDevice: false });
        if (result.error) throw new Error('That authenticator code did not work. Try a new code.');
        if (step === 'verify-enrollment') { setStep('complete'); setMessage('Authenticator enabled. Keep your backup codes in a safe place.'); }
        else { router.replace('/admin'); router.refresh(); }
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Sign-in could not be completed.');
    } finally {
      setBusy(false);
      setCode('');
    }
  }

  return <form className="admin-auth-form" onSubmit={submit}>
    {step === 'password' && <>
      <label htmlFor="admin-email">Email</label>
      <input id="admin-email" type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} />
      <label htmlFor="admin-password">Password</label>
      <input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
    </>}
    {step === 'enroll' && <>
      <h2>Set up your authenticator</h2>
      <p>Every Pondroot administrator needs an authenticator app. Enter your password to begin setup.</p>
      <label htmlFor="admin-enroll-password">Password</label>
      <input id="admin-enroll-password" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
    </>}
    {(step === 'verify-enrollment' || step === 'complete') && <>
      <h2>Confirm your authenticator</h2>
      <p>{step === 'complete' ? 'Your authenticator is ready. Save these backup codes before continuing.' : 'Add this key to your authenticator app, then enter its current code.'}</p>
      <output className="admin-auth-secret">{manualKey}</output>
      <p>Store these one-time backup codes somewhere private. They will not be shown again here.</p>
      <ul className="admin-auth-codes">{backupCodes.map(item => <li key={item}>{item}</li>)}</ul>
    </>}
    {(step === 'totp' || step === 'backup' || step === 'verify-enrollment') && <>
      <label htmlFor="admin-code">{step === 'backup' ? 'Unused backup code' : 'Authenticator code'}</label>
      <input id="admin-code" type="text" inputMode={step === 'backup' ? 'text' : 'numeric'} autoComplete="one-time-code" required value={code} onChange={event => setCode(event.target.value)} />
    </>}
    {message && <p role="status" className="admin-notice">{message}</p>}
    <button type="submit" disabled={busy}>{busy ? 'Please wait…' : step === 'password' ? 'Sign in' : step === 'enroll' ? 'Set up authenticator' : step === 'verify-enrollment' ? 'Verify code' : step === 'complete' ? 'I saved my codes — continue' : 'Continue'}</button>
    {(step === 'totp' || step === 'backup') && <button type="button" className="admin-auth-secondary" onClick={() => { setCode(''); setMessage(''); setStep(step === 'totp' ? 'backup' : 'totp'); }}>{step === 'totp' ? 'Use a backup code' : 'Use authenticator code'}</button>}
  </form>;
}
