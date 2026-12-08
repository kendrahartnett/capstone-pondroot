 'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {useRouter,useSearchParams} from 'next/navigation';
import Link from 'next/link';
import {neonAuthClient} from '../../../lib/neon-auth-client';
import {useText} from '../../language';

export function ManagedAccount({enabled}:{enabled:boolean}){
 const t=useText(),router=useRouter(),params=useSearchParams();
 const {data:session,isPending,refetch}=neonAuthClient.useSession();
 const [mode,setMode]=useState<'signup'|'signin'|'recover'>(params.get('create')==='1'?'signup':params.get('reset')==='1'?'recover':'signin');
 const [email,setEmail]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[verify,setVerify]=useState(false),[needsLink,setNeedsLink]=useState(false),[reset,setReset]=useState(false),[showPassword,setShowPassword]=useState(false);
 const [verifiedSignIn,setVerifiedSignIn]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{if(verify)dialog.current?.showModal();else dialog.current?.close();},[verify]);
 async function connect(existingPassword?:string){
  const response=await fetch('/api/candidate/connect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(existingPassword?{password:existingPassword}:{})});
  const body=await response.json();
  if(response.status===409&&body.needsExistingPassword){setNeedsLink(true);return;}
  if(!response.ok)throw new Error(response.status===429?'limited':'connection');
  setNeedsLink(false);router.push('/my-space');router.refresh();
 }
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy)return;setBusy(true);setMessage('');const data=new FormData(event.currentTarget);
  try{
   if(mode==='recover'){
    if(reset){const result=await neonAuthClient.emailOtp.resetPassword({email,otp:String(data.get('code')),password:String(data.get('password'))});if(result.error)throw new Error();setReset(false);setMode('signin');setMessage(t('Password updated. Sign in with your new password.','Contraseña actualizada. Inicia sesión con tu nueva contraseña.'));}
    else{const result=await neonAuthClient.emailOtp.requestPasswordReset({email});if(result.error)throw new Error();setReset(true);setMessage(t('If this account exists, check its inbox for a reset code.','Si esta cuenta existe, revisa su buzón para ver el código.'));}
    return;
   }
   const password=String(data.get('password'));
   const result=mode==='signup'?await neonAuthClient.signUp.email({email,password,name:String(data.get('name')),callbackURL:'/account'}):await neonAuthClient.signIn.email({email,password});
   if(result.error){
    const {code,status}=result.error;
    if(mode==='signup'&&(code==='USER_ALREADY_EXISTS'||code==='USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL'||status===409)){
     switchMode('signin');
     setMessage(t('This email is already associated with an account. Please sign in.','Este correo ya está asociado con una cuenta. Inicia sesión.'));
     return;
    }
    if(mode==='signin'&&code==='EMAIL_NOT_VERIFIED'){setVerify(true);await resendCode();return;}
    if(status===401){setMessage(t('Email or password was not accepted.','El correo o la contraseña no fueron aceptados.'));return;}
    if(status===429)throw new Error('limited');
    throw new Error('auth');
   }
   if(mode==='signup'&&!result.data?.user?.emailVerified){setVerify(true);return;}
   await refetch();try{await connect();setVerifiedSignIn(false);}catch(error){setVerifiedSignIn(false);if(error instanceof Error&&error.message==='limited')throw error;setMessage(t('You signed in, but your saved work could not open. Select Go to My Pondroot to retry.','Iniciaste sesión, pero tu trabajo guardado no se pudo abrir. Selecciona Ir a Mi Pondroot para reintentar.'));}
  }catch(error){
   setMessage(error instanceof Error&&error.message==='limited'?t('Please wait before trying again.','Espera antes de intentarlo otra vez.'):t('We could not complete this request. Please try again.','No pudimos completar la solicitud. Inténtalo otra vez.'));
  }finally{setBusy(false);}
 }
 async function resendCode(){
  try{
   const result=await neonAuthClient.emailOtp.sendVerificationOtp({email,type:'email-verification'});
   if(result.error)throw new Error();
   setMessage(t('Check your inbox for the new code.','Revisa tu buzón para ver el nuevo código.'));
  }catch{
   setMessage(t('We could not send a new code. Wait a moment and select Send a new code to try again.','No pudimos enviar un nuevo código. Espera un momento y selecciona Enviar un nuevo código para reintentar.'));
  }
 }
 function returnToSignIn(){
  switchMode('signin');
  router.replace('/account');
 }
 async function confirm(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy)return;setBusy(true);setMessage('');
  const code=String(new FormData(event.currentTarget).get('code')||'').replace(/[\s-]/g,'');
  try{
   const result=await neonAuthClient.emailOtp.verifyEmail({email,otp:code});
   if(result.error){
    const {code:reason,status}=result.error;
    setMessage(reason==='OTP_EXPIRED'
      ?t('This code expired. Select Send a new code.','Este código venció. Selecciona Enviar un nuevo código.')
      :reason==='INVALID_OTP'
       ?t('That code does not match. Use the most recent code sent to this email.','El código no coincide. Usa el último código enviado a este correo.')
       :status===429
        ?t('Too many attempts. Wait before trying again.','Demasiados intentos. Espera antes de reintentar.')
        :t('Verification is temporarily unavailable. Try again shortly.','La verificación no está disponible temporalmente. Inténtalo en unos momentos.'));
    return;
   }
   setVerifiedSignIn(true);
   returnToSignIn();
   setMessage(t('Your email is verified. Sign in to continue.','Tu correo está verificado. Inicia sesión para continuar.'));
   // Once Neon accepts the code, session refresh cannot invalidate verification.
   try{await neonAuthClient.signOut();await refetch();}catch{/* The Sign In form stays available if session cleanup fails. */}
  }catch{setMessage(t('We could not confirm verification. Try signing in before requesting a new code.','No pudimos confirmar la verificación. Intenta iniciar sesión antes de pedir un código nuevo.'));}
  finally{setBusy(false);}
 }

 async function link(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setMessage('');try{await connect(String(new FormData(event.currentTarget).get('existingPassword')));}catch{setMessage(t('We could not connect your saved work. Check your original Pondroot password, or wait before trying again.','No pudimos conectar tu trabajo. Revisa tu contraseña original de Pondroot o espera antes de intentarlo otra vez.'));}finally{setBusy(false);}}
 function switchMode(next:'signup'|'signin'|'recover'){setMode(next);setMessage('');setReset(false);setVerify(false);}
 return <main id="main" className="tool-page" tabIndex={-1}><section className="tool-panel account-panel"><p className="eyebrow">Pondroot</p><h1>{needsLink?t('Welcome back to your saved work','Vuelve a tu trabajo guardado'):mode==='signup'?t('Create your account','Crea tu cuenta'):mode==='recover'?t('Reset your password','Restablece tu contraseña'):t('Welcome back','Qué bueno verte de nuevo')}</h1>
 {!enabled?<p>{t('Accounts are temporarily unavailable.','Las cuentas no están disponibles temporalmente.')}</p>:isPending&&!verifiedSignIn?<p role="status">{t('Checking your session…','Comprobando tu sesión…')}</p>:needsLink?<><p>{t('Your email is verified. Enter your original Pondroot password once to reconnect your existing résumés and progress. Your saved work will stay in place.','Tu correo está verificado. Introduce tu contraseña original de Pondroot una vez para conectar tus currículums y progreso. Tu trabajo se conservará.')}</p><form className="account-form" onSubmit={link}><label>{t('Original Pondroot password','Contraseña original de Pondroot')}<input type="password" name="existingPassword" autoComplete="current-password" required maxLength={128}/></label><button disabled={busy}>{t('Connect my saved work','Conectar mi trabajo guardado')}</button></form></>:session?.user&&!verifiedSignIn?<><p>{session.user.email}</p><button type="button" disabled={busy} onClick={async()=>{setBusy(true);try{await connect();}catch{setMessage(t('Could not open your saved work. Please try again.','No pudimos abrir tu trabajo. Inténtalo otra vez.'));}finally{setBusy(false);}}}>{t('Go to My Pondroot','Ir a Mi Pondroot')}</button></>:<><p>{t('Your next chapter starts here. An account is optional.','Tu próximo capítulo empieza aquí. La cuenta es opcional.')}</p><form className="account-form" onSubmit={submit}>{mode==='signup'&&<label>{t('Name','Nombre')}<input name="name" autoComplete="name" required maxLength={100}/></label>}<label>{t('Email address','Correo electrónico')}<input type="email" name="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label>{mode==='recover'&&reset&&<label>{t('Email code','Código del correo')}<input name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={12}/></label>}{(mode!=='recover'||reset)&&<label>{mode==='recover'?t('New password','Nueva contraseña'):t('Password','Contraseña')}<span className="account-password"><input name="password" type={showPassword?'text':'password'} autoComplete={mode==='signin'?'current-password':'new-password'} minLength={mode==="signin"?undefined:12} maxLength={128} required/><button className="account-password-toggle" type="button" aria-pressed={showPassword} onClick={()=>setShowPassword(!showPassword)}>{showPassword?t('Hide','Ocultar'):t('Show','Mostrar')}</button></span></label>}{mode==='signup'&&<small>{t('Use at least 12 characters. Verify your email with a code.','Usa al menos 12 caracteres. Verifica tu correo con un código.')}</small>}<button type="submit" disabled={busy}>{busy?t('Working…','Procesando…'):mode==='signup'?t('Create account','Crear cuenta'):mode==='recover'?reset?t('Update password','Actualizar contraseña'):t('Email me a reset code','Enviarme un código'):t('Sign In','Iniciar sesión')}</button></form>{mode==='signin'&&<button className="text-button" onClick={()=>switchMode('recover')}>{t('Forgot your password?','¿Olvidaste tu contraseña?')}</button>}<button className="text-button" onClick={()=>switchMode(mode==='signup'?'signin':'signup')}>{mode==='signup'?t('Already registered? Sign in','¿Ya tienes cuenta? Inicia sesión'):t('Create an account / Activate existing account','Crear cuenta / Activar cuenta existente')}</button><details><summary>{t('Already used Pondroot?','¿Ya usaste Pondroot?')}</summary><p>{t('Use the same email to activate your updated sign-in. After verifying it, your original password reconnects your saved work. Your existing résumés are kept.','Usa el mismo correo para activar tu nuevo acceso. Después de verificarlo, tu contraseña original conecta tu trabajo guardado. Tus currículums se conservan.')}</p></details></>}
 {message&&!verify&&<p role="status" className="account-feedback">{message}</p>}
 {session?.user&&!verifiedSignIn&&<button className="text-button" disabled={busy} onClick={async()=>{setBusy(true);try{await neonAuthClient.signOut();setNeedsLink(false);await refetch();router.refresh();}finally{setBusy(false);}}}>{t('Sign out','Cerrar sesión')}</button>}
 <div className="account-guest"><Link href="/resume/start">{t('Continue as a guest','Continuar sin cuenta')}</Link></div>
 <dialog ref={dialog} className="verification-modal" aria-labelledby="managed-verify-title" onCancel={event=>{event.preventDefault();if(!busy)returnToSignIn();}}><span aria-hidden="true" className="verification-envelope">✉</span><h2 id="managed-verify-title">{t('Verify your email','Verifica tu correo')}</h2><p>{t('If you received a code, enter it to verify your email. Check spam or junk if needed. If this email is already associated with an account, go back to Sign In.','Si recibiste un código, introdúcelo para verificar tu correo. Revisa el correo no deseado si es necesario. Si este correo ya está asociado con una cuenta, vuelve a iniciar sesión.')}</p><p className="account-email">{email}</p><form className="account-form" onSubmit={confirm}><label>{t('Verification code','Código de verificación')}<input name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={12} autoFocus/></label><button type="submit" disabled={busy}>{busy?t('Checking…','Comprobando…'):t('Verify My Email','Verificar mi correo')}</button></form>{message&&<p role="status">{message}</p>}<button className="text-button" type="button" disabled={busy} onClick={async()=>{setBusy(true);try{await resendCode();}finally{setBusy(false);}}}>{t('Send a new code','Enviar un nuevo código')}</button><button className="text-button" type="button" disabled={busy} onClick={returnToSignIn}>{t('Back to Sign In','Volver a iniciar sesión')}</button></dialog>
 </section></main>;
}
