'use client';
import { useState, type FormEvent } from 'react';
import { useText } from '../language';
import { AnimatedButton } from '../animated-cta';
import Script from 'next/script';

type Fields = { organizationName:string; contactName:string; workEmail:string; website:string; contactRole:string; partnershipInterest:string; message:string };
const initial:Fields={organizationName:'',contactName:'',workEmail:'',website:'',contactRole:'',partnershipInterest:'',message:''};

export function PartnerInquiryForm({enabled,turnstileSiteKey}:{enabled:boolean;turnstileSiteKey?:string}) {
  const t=useText();
  const [fields,setFields]=useState(initial);
  const [state,setState]=useState<'idle'|'sending'|'sent'|'error'|'limited'|'verify'>('idle');
  const update=(key:keyof Fields,value:string)=>setFields(current=>({...current,[key]:value}));
  async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();if(!enabled||state==='sending')return;const data=new FormData(event.currentTarget);setState('sending');try{const result=await fetch('/api/partner-inquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...fields,website_confirm:String(data.get('website_confirm')??''),turnstileToken:String(data.get('cf-turnstile-response')??'')})});if(result.status===429){setState('limited');return;}if(result.status===400&&turnstileSiteKey){setState('verify');return;}if(!result.ok)throw new Error('unavailable');setFields(initial);setState('sent');}catch{setState('error');}}
  return <section className="partner-form-section" aria-labelledby="partner-form-title"><h2 id="partner-form-title">{t('Express interest','Expresa tu interés')}</h2><p>{t('We use these details only to review and reply to your partnership inquiry. We do not publish your information or share it with candidates. An inquiry does not make your organization an approved partner.','Usamos estos datos solo para revisar y responder a tu consulta. No publicamos tu información ni la compartimos con candidatos. Enviar una consulta no aprueba a tu organización como socia.')}</p><p className="partner-privacy">{t('Please do not include candidate information, criminal history, identification numbers, or sensitive documents. No attachments are accepted. Inactive or declined inquiries are deleted 12 months after the last meaningful staff contact; closing an active discussion starts that period.','No incluyas información de candidatos, antecedentes penales, números de identificación ni documentos sensibles. No aceptamos archivos. Eliminamos las consultas inactivas o rechazadas 12 meses después del último contacto sustantivo del equipo; el plazo comienza al cerrar una conversación activa.')}</p>
    {state==='sent'?<div role="status" className="partner-result"><h3>{t('Thank you for reaching out.','Gracias por escribirnos.')}</h3><p>{t('Your inquiry was received for private review. It does not establish a partnership.','Recibimos tu consulta para revisión privada. No establece una asociación.')}</p><button type="button" onClick={()=>setState('idle')}>{t('Send another inquiry','Enviar otra consulta')}</button></div>:<form onSubmit={submit}><div hidden aria-hidden="true"><label>{t('Leave blank','Dejar en blanco')}<input name="website_confirm" tabIndex={-1} autoComplete="off"/></label></div>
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
      <AnimatedButton type="submit" disabled={!enabled||state==='sending'}>{state==='sending'?t('Sending…','Enviando…'):t('Send inquiry','Enviar consulta')}</AnimatedButton>
    </form>}
  </section>;
}
