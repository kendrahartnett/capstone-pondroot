'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useText } from '../language';
import { AnimatedButton } from '../animated-cta';
import Script from 'next/script';

type Fields = { organizationName:string; contactName:string; workEmail:string; website:string; contactRole:string; partnershipInterest:string; message:string };
const initial:Fields={organizationName:'',contactName:'',workEmail:'',website:'',contactRole:'',partnershipInterest:'',message:''};

export function PartnerInquiryForm({enabled,turnstileSiteKey}:{enabled:boolean;turnstileSiteKey?:string}) {
  const t=useText();
  const [fields,setFields]=useState(initial);
  const [state,setState]=useState<'idle'|'sending'|'sent'|'error'|'limited'|'verify'>('idle');
  const closeButton=useRef<HTMLButtonElement>(null);
  function closeModal(){setState('idle');window.setTimeout(()=>document.querySelector<HTMLButtonElement>('.partner-form-section button[type="submit"]')?.focus(),0);}
  useEffect(()=>{if(state!=='sent')return;closeButton.current?.focus();const keydown=(event:KeyboardEvent)=>{if(event.key==='Escape'){closeModal();}if(event.key==='Tab'){event.preventDefault();closeButton.current?.focus();}};document.addEventListener('keydown',keydown);return()=>document.removeEventListener('keydown',keydown);},[state]);
  const update=(key:keyof Fields,value:string)=>setFields(current=>({...current,[key]:value}));
  async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();if(!enabled||state==='sending')return;const data=new FormData(event.currentTarget);setState('sending');try{const result=await fetch('/api/partner-inquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...fields,website_confirm:String(data.get('website_confirm')??''),turnstileToken:String(data.get('cf-turnstile-response')??'')})});if(result.status===429){setState('limited');return;}if(result.status===400&&turnstileSiteKey){setState('verify');return;}if(!result.ok)throw new Error('unavailable');setFields(initial);setState('sent');}catch{setState('error');}}
  return <section className="partner-form-section" aria-labelledby="partner-form-title"><h2 id="partner-form-title">{t('Become a Rooted Partner','Conviértete en socio de Rooted Network')}</h2><p className="partner-form-lead">{t('Tell us a little about your organization. We would love to connect and explore what a partnership could look like.','Cuéntanos un poco sobre tu organización. Nos gustaría conversar y explorar cómo podría ser una colaboración.')}</p><p className="partner-privacy">{t('We use your details to review your inquiry and contact you. A notification with these details is sent to Pondroot by email. Please leave out candidate information, criminal history, ID numbers, and sensitive documents. No attachments. Inactive or declined inquiries are deleted 12 months after the last meaningful staff contact.','Usamos tus datos para revisar la consulta y responderte. Pondroot recibe un aviso por correo con estos datos. No incluyas información de candidatos, antecedentes penales, números de identificación ni documentos sensibles. No aceptamos archivos. Eliminamos las consultas inactivas o rechazadas 12 meses después del último contacto sustantivo del equipo.')}</p>
    <form onSubmit={submit}><p className="partner-required-note">{t('All fields are required except the website.','Todos los campos son obligatorios, excepto el sitio web.')}</p><div hidden aria-hidden="true"><label>{t('Leave blank','Dejar en blanco')}<input name="website_confirm" tabIndex={-1} autoComplete="off"/></label></div>
      <label>{t('Organization name','Nombre de la organización')}<input name="organizationName" value={fields.organizationName} onChange={e=>update('organizationName',e.target.value)} required maxLength={160} /></label>
      <label>{t('Contact person’s name','Nombre de la persona de contacto')}<input name="contactName" value={fields.contactName} onChange={e=>update('contactName',e.target.value)} required maxLength={120} /></label>
      <label>{t('Work email','Correo de trabajo')}<input name="workEmail" type="email" value={fields.workEmail} onChange={e=>update('workEmail',e.target.value)} required maxLength={254} /></label>
      <label>{t('Organization website (optional)','Sitio web de la organización (opcional)')}<input name="website" type="url" value={fields.website} onChange={e=>update('website',e.target.value)} maxLength={300} placeholder="https://" /></label>
      <label>{t('Contact role','Cargo de la persona de contacto')}<input name="contactRole" value={fields.contactRole} onChange={e=>update('contactRole',e.target.value)} required maxLength={120} /></label>
      <label>{t('Partnership interest','Interés en colaborar')}<textarea name="partnershipInterest" value={fields.partnershipInterest} onChange={e=>update('partnershipInterest',e.target.value)} required minLength={5} maxLength={500} rows={3} /></label>
      <label>{t('Message','Mensaje')}<textarea name="message" value={fields.message} onChange={e=>update('message',e.target.value)} required minLength={10} maxLength={1500} rows={5} /></label>
      {turnstileSiteKey&&<><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" strategy="afterInteractive"/><div className="cf-turnstile" data-sitekey={turnstileSiteKey}/></>}
      {state==='error'&&<p className="partner-error" role="alert">{t('We could not send your inquiry. Your words are still here. Please try again later.','No pudimos enviar tu consulta. Tus palabras siguen aquí. Inténtalo de nuevo más tarde.')}</p>}
      {state==='limited'&&<p className="partner-error" role="alert">{t('Too many messages. Please try again in about an hour.','Demasiados mensajes. Inténtalo de nuevo en aproximadamente una hora.')}</p>}
      {state==='verify'&&<p className="partner-error" role="alert">{t('Please complete the check and try again.','Completa la verificación e inténtalo de nuevo.')}</p>}
      {!enabled&&<p className="partner-notice" role="status">{t('Inquiries are not open yet. This form will be available when private review is ready.','Las consultas aún no están abiertas. Este formulario estará disponible cuando la revisión privada esté lista.')}</p>}
      <div className="partner-form-action"><AnimatedButton type="submit" disabled={!enabled||state==='sending'}>{state==='sending'?t('Sending…','Enviando…'):t('Let’s Connect','Conectemos')}</AnimatedButton><small>{t('A conversation, not a commitment.','Una conversación, no un compromiso.')}</small></div>
    </form>
    {state==='sent'&&<div className="partner-modal-backdrop"><div role="dialog" aria-modal="true" aria-labelledby="partner-thanks-title" className="partner-modal"><span className="partner-icon" aria-hidden="true">✦</span><h3 id="partner-thanks-title">{t('Thank you for seeing potential.','Gracias por ver el potencial.')}</h3><p>{t('Your inquiry was received for private review. We’re grateful you want to explore meaningful paths to work with Pondroot. We look forward to connecting with you. This does not yet establish a partnership.','Recibimos tu consulta para revisión privada. Gracias por explorar con Pondroot caminos hacia el empleo. Esperamos conversar contigo. Esto aún no establece una alianza.')}</p><button ref={closeButton} type="button" onClick={closeModal}>{t('Got it','Entendido')}</button></div></div>}
  </section>;
}
