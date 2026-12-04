'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {useRouter,useSearchParams} from 'next/navigation';
import {useText} from '../language';
import {candidateAuthClient} from '../../lib/candidate-auth-client';

type Mode='sign-in'|'create'|'recover';
export default function AccountForm({enabled,verificationRequired}:{enabled:boolean;verificationRequired:boolean}){
 const t=useText(),router=useRouter(),params=useSearchParams();
 const {data:session,isPending}=candidateAuthClient.useSession();
 const previewVerification=process.env.NODE_ENV==='development'&&params.get('previewVerification')==='1';
 const [mode,setMode]=useState<Mode>(params.get('create')==='1'?'create':'sign-in');
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[verificationEmail,setVerificationEmail]=useState(previewVerification?'preview@example.test':''),[resendAt,setResendAt]=useState(0),[showPassword,setShowPassword]=useState(false);
 const [resendReady,setResendReady]=useState(true);
 const [showVerification,setShowVerification]=useState(previewVerification);
 const verificationDialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(showVerification)verificationDialog.current?.showModal();else verificationDialog.current?.close();},[showVerification]);

 useEffect(()=>{if(!resendAt){return;}const remaining=Math.max(0,resendAt-Date.now());const timer=window.setTimeout(()=>setResendReady(true),remaining);return()=>window.clearTimeout(timer);},[resendAt]);
 function waitToResend(){setResendReady(false);setResendAt(Date.now()+60_000);}
 const verified=params.get('verified')==='1'&&!params.get('error');
 const linkError=params.get('error');
 function switchMode(next:Mode){setMode(next);setMessage('');setShowVerification(false);setShowPassword(false);}
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setMessage('');setBusy(true);
  const form=new FormData(event.currentTarget),email=String(form.get('email')||'').trim(),password=String(form.get('password')||'');
  try{
   if(mode==='recover'){
    const result=await candidateAuthClient.requestPasswordReset({email,redirectTo:'/account/reset-password'});
    if(result.error)throw new Error();
    setMessage(t('If that account exists, a password reset link is on its way.','Si esa cuenta existe, recibirás un enlace para restablecer la contraseña.'));
   }else if(mode==='create'){
    const result=await candidateAuthClient.signUp.email({name:String(form.get('name')||'').trim(),email,password,callbackURL:'/account?verified=1'});
    if(result.error){setVerificationEmail(email);setMode('sign-in');setMessage(t('We could not confirm that your verification email was sent. Your account may already exist. Request another link below; you do not need to register again.','No pudimos confirmar el envío del correo. Es posible que tu cuenta ya exista. Pide otro enlace abajo; no necesitas registrarte otra vez.'));return;}
    if(verificationRequired&&!result.data?.user?.emailVerified){setVerificationEmail(email);setShowVerification(true);waitToResend();}
    else{router.push('/my-space');router.refresh();}
   }else{
    const result=await candidateAuthClient.signIn.email({email,password});
    if(result.error){setMessage(result.error.status===403?t('Verify your email before signing in. Use the link in your inbox, or request a new one below.','Verifica tu correo antes de iniciar sesión. Usa el enlace en tu buzón o pide uno nuevo abajo.'):t('Email or password was not accepted. Try again or reset your password.','El correo o la contraseña no fueron aceptados. Inténtalo de nuevo o restablece tu contraseña.'));if(result.error.status===403)setVerificationEmail(email);return;}
    router.push('/my-space');router.refresh();
   }
  }catch{setMessage(t('Could not complete this request. Check your details and try again.','No pudimos completar la solicitud. Revisa tus datos e inténtalo de nuevo.'));}
  finally{setBusy(false);}
 }
 async function resend(){if(!verificationEmail||busy||!resendReady)return;setBusy(true);setMessage('');try{const result=await candidateAuthClient.sendVerificationEmail({email:verificationEmail,callbackURL:'/account?verified=1'});if(result.error)throw new Error();waitToResend();setMessage(t('If this account needs verification, a new link has been requested. Check your inbox and spam folder.','Si esta cuenta necesita verificación, se solicitó un enlace nuevo. Revisa tu buzón y correo no deseado.'));}catch{setMessage(t('Could not resend the link. Please try again later.','No pudimos reenviar el enlace. Inténtalo más tarde.'));}finally{setBusy(false);}}
 return <main id="main" tabIndex={-1} className="tool-page"><div className="tool-panel account-panel"><p className="eyebrow">{t('Your Pondroot account','Tu cuenta de Pondroot')}</p>
 {!enabled?<><h1>{t('Accounts are coming.','Las cuentas estarán disponibles pronto.')}</h1><p>{t('Account creation and sign-in are not open here yet.','La creación de cuentas y el inicio de sesión todavía no están disponibles aquí.')}</p></>
 :isPending?<p role="status">{t('Checking your account…','Comprobando tu cuenta…')}</p>
 :linkError?<div className="account-confirmation"><h1>{t('This verification link did not work.','Este enlace de verificación no funcionó.')}</h1><p>{t('It may have expired or already been used. Sign in if your account is active, or request a new verification email.','Es posible que haya vencido o que ya se haya usado. Inicia sesión si tu cuenta está activa o pide un correo de verificación nuevo.')}</p><button className="text-button" type="button" onClick={()=>router.replace('/account')}>{t('Return to Sign In','Volver a iniciar sesión')}</button></div>
 :verified?<div className="account-confirmation"><h1>{session?.user?.emailVerified?t('Your email is verified!','¡Tu correo está verificado!'):t('Continue to your account','Continúa a tu cuenta')}</h1><p>{session?.user?.emailVerified?t('Your Pondroot account is ready.','Tu cuenta de Pondroot está lista.'):t('Sign in to confirm your account is ready.','Inicia sesión para confirmar que tu cuenta está lista.')}</p>{session?.user?.emailVerified?<Link className="account-primary-link" href="/my-space">{t('Go to My Space','Ir a Mi espacio')}</Link>:<button className="account-primary-link" type="button" onClick={()=>router.replace('/account')}>{t('Sign in to continue','Inicia sesión para continuar')}</button>}</div>
 :session?.user&&(session.user.emailVerified||!verificationRequired)?<><h1>{t('Welcome back!','¡Qué bueno verte de nuevo!')}</h1><p>{session.user.email}</p><Link href="/my-space">{t('Go to My Space','Ir a Mi espacio')}</Link></>
 :<><h1>{mode==='create'?t('Create your account','Crea tu cuenta'):mode==='recover'?t('Reset your password','Restablece tu contraseña'):t('Welcome back','Qué bueno verte de nuevo')}</h1><p>{mode==='sign-in'?t('Sign in to continue your employment preparation.','Inicia sesión para continuar con tu preparación para el empleo.'):t('An account is optional. You can keep exploring as a guest, and nothing is saved online without your choice.','La cuenta es opcional. Puedes seguir como invitado/a, y nada se guarda en línea sin que tú lo elijas.')}</p>
 <form onSubmit={submit} className="account-form">{mode==='create'&&<label>{t('Name','Nombre')}<input name="name" autoComplete="name" required maxLength={100}/></label>}<label>{t('Email address','Correo electrónico')}<input name="email" type="email" autoComplete="email" required maxLength={254}/></label>{mode!=='recover'&&<label>{t('Password','Contraseña')}<span className="account-password"><input name="password" type={showPassword?'text':'password'} autoComplete={mode==='create'?'new-password':'current-password'} minLength={mode==='create'?12:undefined} maxLength={128} required/><button type="button" className="account-password-toggle" aria-label={showPassword?t('Hide password','Ocultar contraseña'):t('Show password','Mostrar contraseña')} aria-pressed={showPassword} onClick={()=>setShowPassword(!showPassword)}>{showPassword?t('Hide','Ocultar'):t('Show','Mostrar')}</button></span></label>}{mode==='create'&&<p>{t('Use at least 12 characters. We’ll email you a verification link.','Usa al menos 12 caracteres. Te enviaremos un enlace de verificación por correo.')}</p>}<button disabled={busy} type="submit">{busy?t('Working…','Procesando…'):mode==='create'?t('Create account','Crear cuenta'):mode==='recover'?t('Send reset link','Enviar enlace'):t('Sign In','Iniciar sesión')}</button></form>
 {mode==='sign-in'&&<><button className="text-button" type="button" onClick={()=>switchMode('recover')}>{t('Forgot your password?','¿Olvidaste tu contraseña?')}</button><p className="account-new">{t('New to Pondroot?','¿Nuevo/a en Pondroot?')} <button className="text-button" type="button" onClick={()=>switchMode('create')}>{t('Create an account','Crear una cuenta')}</button></p></>}{mode!=='sign-in'&&<button className="text-button" type="button" onClick={()=>switchMode('sign-in')}>{t('Return to Sign In','Volver a iniciar sesión')}</button>}{verificationRequired&&verificationEmail&&mode==='sign-in'&&<button className="text-button" disabled={previewVerification||busy||!resendReady} type="button" onClick={()=>void resend()}>{t('Resend verification email','Reenviar correo de verificación')}</button>}</>}
 <dialog ref={verificationDialog} className="verification-modal" aria-labelledby="verification-modal-title" onCancel={()=>{setShowVerification(false);setMode('sign-in');}}>
 <span className="verification-envelope" aria-hidden="true">✉</span><h2 id="verification-modal-title">{t('Verify your email','Verifica tu correo')}</h2>
 <p>{previewVerification?t('Local design preview — no email was sent.','Vista previa local — no se envió ningún correo.'):t("You're almost there! We've sent a verification email to:",'¡Ya casi terminas! Enviamos un correo de verificación a:')}</p><p className="account-email">{verificationEmail}</p>
 <p>{t('Open your inbox and follow the instructions to activate your Pondroot account.','Abre tu buzón y sigue las instrucciones para activar tu cuenta de Pondroot.')}</p>
 <p className="account-hint">{t("Can't find it? Check your spam or junk folder.",'¿No lo encuentras? Revisa la carpeta de correo no deseado.')}</p>
 <button type="button" className="account-primary-link" autoFocus onClick={()=>switchMode('sign-in')}>{t('Check Your Email','Revisa tu correo')}</button>
 <button type="button" className="text-button" disabled={previewVerification||busy||!resendReady} onClick={()=>void resend()}>{t('Resend verification email','Reenviar correo de verificación')}</button>
 {!resendReady&&<small>{t('Wait a minute before requesting another link.','Espera un minuto antes de pedir otro enlace.')}</small>}
 {message&&<p role="status">{message}</p>}
 </dialog>
 {enabled&&mode==='sign-in'&&!showVerification&&<details className="account-resend"><summary>{t('Need a verification email?','¿Necesitas un correo de verificación?')}</summary><label>{t('Account email','Correo de la cuenta')}<input type="email" value={verificationEmail} onChange={event=>setVerificationEmail(event.target.value)} autoComplete="email" maxLength={254}/></label><button type="button" className="text-button" disabled={busy||!resendReady||!verificationEmail.includes('@')} onClick={()=>void resend()}>{t('Send verification link','Enviar enlace de verificación')}</button></details>}
 {message&&<p role="status" className="account-feedback">{message}</p>}<div className="account-guest"><p>{t('You can explore Pondroot without an account.','Puedes explorar Pondroot sin una cuenta.')}</p><Link href="/resume/start">{t('Continue as a guest','Continuar sin cuenta')}</Link></div></div></main>;
}
