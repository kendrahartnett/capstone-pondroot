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
 const dialog=useRef<HTMLDialogElement>(null),password=useRef('');
 useEffect(()=>{if(verify)dialog.current?.showModal();else dialog.current?.close();},[verify]);
 async function connect(existingPassword?:string){
  const response=await fetch('/api/candidate/connect',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(existingPassword?{password:existingPassword}:{})});
  const body=await response.json();
  if(response.status===409&&body.needsExistingPassword){setNeedsLink(true);return;}
  if(!response.ok)throw new Error(response.status===429?'limited':'connection');
  password.current='';setNeedsLink(false);router.push('/my-space');router.refresh();
 }
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy)return;setBusy(true);setMessage('');const data=new FormData(event.currentTarget);
  try{
   if(mode==='recover'){
    if(reset){const result=await neonAuthClient.emailOtp.resetPassword({email,otp:String(data.get('code')),password:String(data.get('password'))});if(result.error)throw new Error();setReset(false);setMode('signin');setMessage(t('Password updated. Sign in with your new password.','Contraseña actualizada. Inicia sesión con tu nueva contraseña.'));}
    else{const result=await neonAuthClient.emailOtp.requestPasswordReset({email});if(result.error)throw new Error();setReset(true);setMessage(t('If this account exists, check its inbox for a reset code.','Si esta cuenta existe, revisa su buzón para ver el código.'));}
    return;
   }
   password.current=String(data.get('password'));
   const result=mode==='signup'?await neonAuthClient.signUp.email({email,password:password.current,name:String(data.get('name')),callbackURL:'/account'}):await neonAuthClient.signIn.email({email,password:password.current});
   if(result.error){if(result.error.status===403){const sent=await neonAuthClient.emailOtp.sendVerificationOtp({email,type:'email-verification'});if(sent.error)throw new Error();setVerify(true);return;}throw new Error();}
   if(mode==='signup'&&!result.data?.user?.emailVerified){setVerify(true);return;}
   await refetch();await connect();
  }catch(error){const status=error&&typeof error==='object'&&'status' in error?error.status:undefined;
   if(status===403&&mode!=='recover'){try{const sent=await neonAuthClient.emailOtp.sendVerificationOtp({email,type:'email-verification'});if(sent.error)throw new Error();setVerify(true);}catch{setMessage(t('We could not send your verification code. Please try signing in again later.','No pudimos enviar tu código. Intenta iniciar sesión más tarde.'));}}
   else setMessage(error instanceof Error&&error.message==='limited'?t('Please wait before trying again.','Espera antes de intentarlo otra vez.'):status===401?t('Email or password was not accepted. If you used Pondroot before this update, activate your sign-in below using the same email.','El correo o la contraseña no fueron aceptados. Si usaste Pondroot antes, activa tu acceso abajo con el mismo correo.'):t('We could not complete this request. Your saved work is still safe. Please try again.','No pudimos completar la solicitud. Tu trabajo guardado sigue seguro. Inténtalo otra vez.'));
  }finally{setBusy(false);}
 }
 async function confirm(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy)return;setBusy(true);setMessage('');const code=String(new FormData(event.currentTarget).get('code')||'').trim();let accepted=false;
  try{const result=await neonAuthClient.emailOtp.verifyEmail({email,otp:code});if(result.error)throw new Error();accepted=true;
   const current=await neonAuthClient.getSession();
   if(!current.data?.user&&password.current){const login=await neonAuthClient.signIn.email({email,password:password.current});if(login.error)throw new Error();}
   setVerify(false);setMode('signin');await refetch();await connect();
  }catch{setMessage(accepted?t('Your email is verified. We could not open your saved work yet. Sign in again to continue.','Tu correo está verificado. Aún no pudimos abrir tu trabajo guardado. Inicia sesión otra vez para continuar.'):t('That code was not accepted or has expired. Check the latest email.','El código no fue aceptado o venció. Revisa el correo más reciente.'));}finally{setBusy(false);}
 }
 async function link(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setMessage('');try{await connect(String(new FormData(event.currentTarget).get('existingPassword')));}catch{setMessage(t('We could not connect your saved work. Check your original Pondroot password, or wait before trying again.','No pudimos conectar tu trabajo. Revisa tu contraseña original de Pondroot o espera antes de intentarlo otra vez.'));}finally{setBusy(false);}}
 function switchMode(next:'signup'|'signin'|'recover'){setMode(next);setMessage('');setReset(false);setVerify(false);password.current='';}
 return <main id="main" className="tool-page" tabIndex={-1}><section className="tool-panel account-panel"><p className="eyebrow">Pondroot</p><h1>{needsLink?t('Welcome back to your saved work','Vuelve a tu trabajo guardado'):mode==='signup'?t('Create your account','Crea tu cuenta'):mode==='recover'?t('Reset your password','Restablece tu contraseña'):t('Welcome back','Qué bueno verte de nuevo')}</h1>
 {!enabled?<p>{t('Accounts are temporarily unavailable.','Las cuentas no están disponibles temporalmente.')}</p>:isPending?<p role="status">{t('Checking your session…','Comprobando tu sesión…')}</p>:needsLink?<><p>{t('Your email is verified. Enter your original Pondroot password once to reconnect your existing résumés and progress. Your saved work will stay in place.','Tu correo está verificado. Introduce tu contraseña original de Pondroot una vez para conectar tus currículums y progreso. Tu trabajo se conservará.')}</p><form className="account-form" onSubmit={link}><label>{t('Original Pondroot password','Contraseña original de Pondroot')}<input type="password" name="existingPassword" autoComplete="current-password" required maxLength={128}/></label><button disabled={busy}>{t('Connect my saved work','Conectar mi trabajo guardado')}</button></form></>:session?.user?<><p>{session.user.email}</p><button type="button" disabled={busy} onClick={async()=>{setBusy(true);try{await connect();}catch{setMessage(t('Could not open your saved work. Please try again.','No pudimos abrir tu trabajo. Inténtalo otra vez.'));}finally{setBusy(false);}}}>{t('Go to My Pondroot','Ir a Mi Pondroot')}</button></>:<><p>{t('Your next chapter starts here. An account is optional.','Tu próximo capítulo empieza aquí. La cuenta es opcional.')}</p><form className="account-form" onSubmit={submit}>{mode==='signup'&&<label>{t('Name','Nombre')}<input name="name" autoComplete="name" required maxLength={100}/></label>}<label>{t('Email address','Correo electrónico')}<input type="email" name="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required/></label>{mode==='recover'&&reset&&<label>{t('Email code','Código del correo')}<input name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={12}/></label>}{(mode!=='recover'||reset)&&<label>{mode==='recover'?t('New password','Nueva contraseña'):t('Password','Contraseña')}<span className="account-password"><input name="password" type={showPassword?'text':'password'} autoComplete={mode==='signin'?'current-password':'new-password'} minLength={12} maxLength={128} required/><button className="account-password-toggle" type="button" aria-pressed={showPassword} onClick={()=>setShowPassword(!showPassword)}>{showPassword?t('Hide','Ocultar'):t('Show','Mostrar')}</button></span></label>}{mode==='signup'&&<small>{t('Use at least 12 characters. Verify your email with a code.','Usa al menos 12 caracteres. Verifica tu correo con un código.')}</small>}<button type="submit" disabled={busy}>{busy?t('Working…','Procesando…'):mode==='signup'?t('Create account','Crear cuenta'):mode==='recover'?reset?t('Update password','Actualizar contraseña'):t('Email me a reset code','Enviarme un código'):t('Sign In','Iniciar sesión')}</button></form>{mode==='signin'&&<button className="text-button" onClick={()=>switchMode('recover')}>{t('Forgot your password?','¿Olvidaste tu contraseña?')}</button>}<button className="text-button" onClick={()=>switchMode(mode==='signup'?'signin':'signup')}>{mode==='signup'?t('Already registered? Sign in','¿Ya tienes cuenta? Inicia sesión'):t('Create an account / Activate existing account','Crear cuenta / Activar cuenta existente')}</button><details><summary>{t('Already used Pondroot?','¿Ya usaste Pondroot?')}</summary><p>{t('Use the same email to activate your updated sign-in. After verifying it, your original password reconnects your saved work. Your existing résumés are kept.','Usa el mismo correo para activar tu nuevo acceso. Después de verificarlo, tu contraseña original conecta tu trabajo guardado. Tus currículums se conservan.')}</p></details></>}
 {message&&!verify&&<p role="status" className="account-feedback">{message}</p>}
 {session?.user&&<button className="text-button" disabled={busy} onClick={async()=>{setBusy(true);try{await neonAuthClient.signOut();password.current='';setNeedsLink(false);await refetch();router.refresh();}finally{setBusy(false);}}}>{t('Sign out','Cerrar sesión')}</button>}
 <div className="account-guest"><Link href="/resume/start">{t('Continue as a guest','Continuar sin cuenta')}</Link></div>
 <dialog ref={dialog} className="verification-modal" aria-labelledby="managed-verify-title" onCancel={()=>{setVerify(false);password.current='';}}><span aria-hidden="true" className="verification-envelope">✉</span><h2 id="managed-verify-title">{t('Verify your email','Verifica tu correo')}</h2><p>{t('Enter the code from your email to activate your account. Check spam or junk if needed.','Introduce el código de tu correo para activar tu cuenta. Revisa el correo no deseado si es necesario.')}</p><p className="account-email">{email}</p><form className="account-form" onSubmit={confirm}><label>{t('Verification code','Código de verificación')}<input name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={12} autoFocus/></label><button type="submit" disabled={busy}>{busy?t('Checking…','Comprobando…'):t('Verify My Email','Verificar mi correo')}</button></form>{message&&<p role="alert">{message}</p>}<button className="text-button" type="button" onClick={()=>{setVerify(false);password.current='';}}>{t('Close','Cerrar')}</button></dialog>
 </section></main>;
}
