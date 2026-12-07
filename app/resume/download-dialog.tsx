"use client";
import {useEffect,useState} from 'react';
import {useText} from '../language';

export function FollowUp(){
 const t=useText();
 const [enabled,setEnabled]=useState(false),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
 useEffect(()=>{const controller=new AbortController();fetch('/api/impact',{signal:controller.signal,cache:'no-store'}).then(response=>response.json()).then(value=>setEnabled(value.enabled===true)).catch(()=>{});return()=>controller.abort();},[]);
 if(!enabled)return null;
 return <details><summary>{t('Optional email check-in','Seguimiento opcional por correo')}</summary>
 <form onSubmit={async event=>{
  event.preventDefault();
  if(busy)return;
  const form=event.currentTarget;
  const email=new FormData(form).get('email');
  setBusy(true);setStatus('');
  try{
   const response=await fetch('/api/impact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,consent:true,version:'impact-v1'}),signal:AbortSignal.timeout(10000)});
   if(!response.ok)throw new Error();
   form.reset();setStatus(t('Your one-time check-in choice was saved.','Guardamos tu permiso para un solo seguimiento.'));
  }catch{setStatus(t('Could not confirm your choice. Try again.','No se pudo confirmar tu elección. Intenta otra vez.'));}
  finally{setBusy(false);}
 }}>
 <label className="resume-field">{t('Email for the check-in','Correo para el seguimiento')}<input name="email" type="email" required maxLength={254}/></label>
 <label><input type="checkbox" required/> {t('Pondroot may email me once to ask whether this helped.','Pondroot puede enviarme un correo una vez para preguntar si esto me ayudó.')}</label>
 <details><summary>{t('How we use your email','Cómo usamos tu correo')}</summary><p>{t('If you say yes, we store your email and permission in Neon. We remove the contact when it is taken for the one-time message, or automatically within 90 days. Backups may keep a deleted copy for up to 6 more hours, within that limit.','Si aceptas, guardamos tu correo y permiso en Neon. Eliminamos el contacto cuando se toma para el mensaje único o automáticamente dentro de 90 días. Las copias de seguridad pueden conservar una copia eliminada hasta 6 horas más, dentro de ese límite.')}</p><p>{t('No résumé is sent. This does not create an account or share your profile with employers.','No se envía ningún currículum. Esto no crea una cuenta ni comparte tu perfil con empleadores.')}</p></details>
 <button disabled={busy} type="submit">{t('Save my email choice','Guardar mi elección')}</button><p role="status">{status}</p>
 </form></details>;
}
