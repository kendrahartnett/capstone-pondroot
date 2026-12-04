'use client';
import {useState,type FormEvent} from 'react';
import {useSearchParams,useRouter} from 'next/navigation';
import Link from 'next/link';
import {createAuthClient} from 'better-auth/react';
const candidateAuthClient=createAuthClient({basePath:'/api/candidate-auth'});
import {useText} from '../../language';

export default function ResetPasswordForm(){
 const t=useText(),params=useSearchParams(),router=useRouter(),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const token=params.get('token');
 async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();if(!token)return;const form=new FormData(event.currentTarget),password=String(form.get('password')||'');setBusy(true);setMessage('');try{const result=await candidateAuthClient.resetPassword({newPassword:password,token});if(result.error)throw new Error();setMessage(t('Password updated. Please sign in.','Contraseña actualizada. Inicia sesión.'));router.push('/account');}catch{setMessage(t('This link did not work or has expired. Request a new one.','Este enlace no funcionó o venció. Pide uno nuevo.'));}finally{setBusy(false);}}
 return <main id="main" className="tool-page"><div className="tool-panel account-panel"><h1>{t('Choose a new password','Elige una contraseña nueva')}</h1>{token?<form className="account-form" onSubmit={submit}><label>{t('New password (at least 12 characters)','Nueva contraseña (al menos 12 caracteres)')}<input type="password" name="password" autoComplete="new-password" minLength={12} maxLength={128} required/></label><button disabled={busy}>{t('Update password','Actualizar contraseña')}</button></form>:<p>{t('This reset link is missing or expired.','Falta el enlace o ha vencido.')}</p>}{message&&<p role="status">{message}</p>}<Link href="/account?reset=1">{t('Back to sign in','Volver a iniciar sesión')}</Link></div></main>;
}
