'use client';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useText } from '../language';
import { candidateAuthClient } from '../../lib/candidate-auth-client';

export default function AccountForm({ enabled }: { enabled: boolean }) {
  const t = useText();
  const { data: session, isPending } = candidateAuthClient.useSession();
  const [mode, setMode] = useState<'sign-in' | 'create'>('sign-in');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(''); setBusy(true);
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') || '').trim();
    const password = String(form.get('password') || '');
    try {
      const result = mode === 'create'
        ? await candidateAuthClient.signUp.email({ name: String(form.get('name') || '').trim(), email, password })
        : await candidateAuthClient.signIn.email({ email, password });
      if (result.error) setMessage(t('Could not complete this request. Check your details and try again.', 'No pudimos completar la solicitud. Revisa tus datos e inténtalo de nuevo.'));
      else window.location.reload();
    } catch { setMessage(t('Account service is unavailable. Your guest work is still here.', 'El servicio de cuentas no está disponible. Tu trabajo como invitado sigue aquí.')); }
    finally { setBusy(false); }
  }

  async function signOut() {
    setBusy(true); setMessage('');
    try { const result = await candidateAuthClient.signOut(); if (result.error) throw new Error(); window.location.reload(); }
    catch { setMessage(t('Could not sign out. Please try again.', 'No pudimos cerrar la sesión. Inténtalo de nuevo.')); setBusy(false); }
  }

  return <main id="main" tabIndex={-1} className="tool-page"><div className="tool-panel account-panel">
    <p className="eyebrow">{t('Your Pondroot account', 'Tu cuenta de Pondroot')}</p>
    {!enabled ? <><h1>{t('Accounts are coming.', 'Las cuentas estarán disponibles pronto.')}</h1><p>{t('Account creation and sign-in are not open here yet.', 'La creación de cuentas y el inicio de sesión todavía no están disponibles aquí.')}</p></>
      : isPending ? <p role="status">{t('Checking your account…', 'Comprobando tu cuenta…')}</p>
      : session ? <><h1>{t('You are signed in.', 'Has iniciado sesión.')}</h1><p>{session.user.email}</p><p>{t('Your résumé is still in this tab unless you save an editable draft. Signing in does not save or share it.', 'Tu currículum permanece en esta pestaña a menos que guardes un borrador editable. Iniciar sesión no lo guarda ni lo comparte.')}</p><button type="button" disabled={busy} onClick={signOut}>{t('Sign out', 'Cerrar sesión')}</button></>
      : <><h1>{mode === 'create' ? t('Create your account', 'Crea tu cuenta') : t('Sign in to Pondroot', 'Inicia sesión en Pondroot')}</h1><p>{t('An account is optional. It does not save or share your résumé.', 'La cuenta es opcional. No guarda ni comparte tu currículum.')}</p><form onSubmit={submit} className="account-form">{mode === 'create' && <label>{t('Name', 'Nombre')}<input name="name" autoComplete="name" required maxLength={100} /></label>}<label>{t('Email', 'Correo electrónico')}<input name="email" type="email" autoComplete="email" required maxLength={254} /></label><label>{t('Password', 'Contraseña')}<input name="password" type="password" autoComplete={mode === 'create' ? 'new-password' : 'current-password'} minLength={12} maxLength={128} required /></label>{mode === 'create' && <p>{t('Use at least 12 characters. Password recovery is not available in this local preview.', 'Usa al menos 12 caracteres. La recuperación de contraseña no está disponible en esta vista local.')}</p>}<button disabled={busy} type="submit">{busy ? t('Working…', 'Procesando…') : mode === 'create' ? t('Create account', 'Crear cuenta') : t('Sign in', 'Iniciar sesión')}</button></form><button className="text-button" type="button" onClick={() => { setMode(mode === 'create' ? 'sign-in' : 'create'); setMessage(''); }}>{mode === 'create' ? t('Already have an account? Sign in', '¿Ya tienes una cuenta? Inicia sesión') : t('Create an account', 'Crear una cuenta')}</button></>}
    {message && <p role="alert">{message}</p>}
    <p>{t('You can always continue without an account.', 'Siempre puedes continuar sin una cuenta.')}</p><Link href="/resume/start">{t('Continue as a guest', 'Continuar sin cuenta')}</Link>
  </div></main>;
}
