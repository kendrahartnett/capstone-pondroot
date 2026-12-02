'use client';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useText } from '../language';
import { candidateAuthClient } from '../../lib/candidate-auth-client';

export default function AccountForm({ enabled, verificationRequired }: { enabled: boolean; verificationRequired: boolean }) {
  const t=useText(),router=useRouter(),params=useSearchParams();
  const {data:session,isPending}=candidateAuthClient.useSession();
  const [mode,setMode]=useState<'sign-in'|'create'|'recover'>(params.get('create')==='1'?'create':'sign-in');
  const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
  const [lastEmail,setLastEmail]=useState('');

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();setMessage('');setBusy(true);
    const form=new FormData(event.currentTarget),email=String(form.get('email')||'').trim(),password=String(form.get('password')||'');setLastEmail(email);
    try {
      if(mode==='recover'){
        const result=await candidateAuthClient.requestPasswordReset({email,redirectTo:'/account/reset-password'});
        if(result.error)throw new Error(result.error.code||'reset');
        setMessage(t('If that account exists, a password reset link is on its way.','Si esa cuenta existe, recibirás un enlace para restablecer la contraseña.'));
      } else if(mode==='create'){
        const result=await candidateAuthClient.signUp.email({name:String(form.get('name')||'').trim(),email,password,callbackURL:'/my-space'});
        if(result.error)throw new Error(result.error.code||'signup');
        setMessage(verificationRequired?t('Check your email to verify your account. Keep this tab open if you want to save your guest work after verification.','Revisa tu correo para verificar tu cuenta. Mantén abierta esta pestaña si quieres guardar tu trabajo como invitado después de verificarla.'):t('Account created. You can choose what to save in My Space.','Cuenta creada. Puedes elegir qué guardar en Mi espacio.'));
        if(!verificationRequired||result.data?.user?.emailVerified)router.push('/my-space');
      } else {
        const result=await candidateAuthClient.signIn.email({email,password});
        if(result.error){setMessage(result.error.status===403?t('Verify your email before signing in. You can request another link below.','Verifica tu correo antes de iniciar sesión. Puedes pedir otro enlace abajo.'):t('Email or password was not accepted. Try again or reset your password.','El correo o la contraseña no fueron aceptados. Inténtalo de nuevo o restablece tu contraseña.'));return;}
        router.push('/my-space');router.refresh();
      }
    }catch{setMessage(t('Could not complete this request. Check your details and try again.','No pudimos completar la solicitud. Revisa tus datos e inténtalo de nuevo.'));}
    finally{setBusy(false);}
  }
  async function resend(){if(!lastEmail)return;setBusy(true);try{const result=await candidateAuthClient.sendVerificationEmail({email:lastEmail,callbackURL:'/my-space'});if(result.error)throw new Error();setMessage(t('If that account needs verification, a new link is on its way.','Si esa cuenta necesita verificación, recibirás un enlace nuevo.'));}catch{setMessage(t('Could not send the link. Try again later.','No pudimos enviar el enlace. Inténtalo más tarde.'));}finally{setBusy(false);}}

  return <main id="main" tabIndex={-1} className="tool-page"><div className="tool-panel account-panel">
    <p className="eyebrow">{t('Your Pondroot account','Tu cuenta de Pondroot')}</p>
    {!enabled?<><h1>{t('Accounts are coming.','Las cuentas estarán disponibles pronto.')}</h1><p>{t('Account creation and sign-in are not open here yet.','La creación de cuentas y el inicio de sesión todavía no están disponibles aquí.')}</p></>
    :isPending?<p role="status">{t('Checking your account…','Comprobando tu cuenta…')}</p>
    :session?<><h1>{t('Welcome back!','¡Qué bueno verte de nuevo!')}</h1><p>{session.user.email}</p><p>{t('Your guest work is still in this tab. Save it from My Space when you choose.','Tu trabajo como invitado sigue en esta pestaña. Guárdalo desde Mi espacio cuando tú decidas.')}</p><Link href="/my-space">{t('Go to My Space','Ir a Mi espacio')}</Link></>
    :<><h1>{mode==='create'?t('Create your account','Crea tu cuenta'):mode==='recover'?t('Reset your password','Restablece tu contraseña'):t('Sign in to Pondroot','Inicia sesión en Pondroot')}</h1><p>{t('An account is optional. You can keep exploring as a guest, and nothing is saved online without your choice.','La cuenta es opcional. Puedes seguir como invitado/a, y nada se guarda en línea sin que tú lo elijas.')}</p>
      <form onSubmit={submit} className="account-form">{mode==='create'&&<label>{t('Name','Nombre')}<input name="name" autoComplete="name" required maxLength={100}/></label>}<label>{t('Email','Correo electrónico')}<input name="email" type="email" autoComplete="email" required maxLength={254}/></label>{mode!=='recover'&&<label>{t('Password','Contraseña')}<input name="password" type="password" autoComplete={mode==='create'?'new-password':'current-password'} minLength={12} maxLength={128} required/></label>}{mode==='create'&&<p>{verificationRequired?t('Use at least 12 characters. We will email a verification link.','Usa al menos 12 caracteres. Te enviaremos un enlace de verificación.'):t('Use at least 12 characters.','Usa al menos 12 caracteres.')}</p>}<button disabled={busy} type="submit">{busy?t('Working…','Procesando…'):mode==='create'?t('Create account','Crear cuenta'):mode==='recover'?t('Send reset link','Enviar enlace'):t('Sign in','Iniciar sesión')}</button></form>
      {verificationRequired&&lastEmail&&mode!=='recover'&&<button className="text-button" disabled={busy} onClick={resend} type="button">{t('Resend verification email','Reenviar correo de verificación')}</button>}
      <div className="account-mode-actions"><button className="text-button" type="button" onClick={()=>{setMode(mode==='create'?'sign-in':'create');setMessage('');}}>{mode==='create'?t('Already have an account? Sign in','¿Ya tienes una cuenta? Inicia sesión'):t('Create an account','Crear una cuenta')}</button><button className="text-button" type="button" onClick={()=>{setMode(mode==='recover'?'sign-in':'recover');setMessage('');}}>{mode==='recover'?t('Back to sign in','Volver a iniciar sesión'):t('Forgot your password?','¿Olvidaste tu contraseña?')}</button></div>
    </>}
    {message&&<p role="status">{message}</p>}
    <p>{t('Your next chapter can start without an account.','Tu próximo capítulo puede comenzar sin una cuenta.')}</p><Link href="/resume/start">{t('Continue as a guest','Continuar sin cuenta')}</Link>
  </div></main>;
}
