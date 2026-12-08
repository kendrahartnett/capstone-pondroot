'use client';
import {useState,useRef} from 'react';
import Link from 'next/link';
import {useLanguage} from '../language';
import {useResume} from '../resume/provider';
import {opportunityAlignment} from '../../lib/opportunity-alignment';
import type {PublicOpportunity} from './data';

export function CandidateOpportunityActions({item,introductionsEnabled=false}:{item:PublicOpportunity;introductionsEnabled?:boolean}){
 const {es}=useLanguage();const t=(en:string,sp:string)=>es?sp:en;
 const {confirmedSkills}=useResume();const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[saved,setSaved]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const safeApply=(()=>{try{const url=new URL(item.application_url??'');return !item.demo&&url.protocol==='https:'&&!url.username&&!url.password?url.href:null;}catch{return null;}})();
 const alignment=opportunityAlignment(confirmedSkills,item);
 async function save(){
  if(busy)return;setBusy(true);setMessage('');
  if(item.demo){setSaved(true);setMessage(t('Interested in sample. No application was submitted.','Me interesa el ejemplo. No se envió una solicitud.'));dialog.current?.showModal();setBusy(false);return;}
  try{
   const list=await fetch('/api/candidate/applications',{cache:'no-store'});if(list.status===401){dialog.current?.showModal();return;}if(!list.ok)throw new Error();
   const data=await list.json();if(data.applications.some((entry:{opportunity_id:string|null})=>entry.opportunity_id===item.id)){setSaved(true);setMessage(t('Already in My Applications.','Ya está en Mis solicitudes.'));return;}
   const response=await fetch('/api/candidate/applications',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:item.title,company:item.organization,url:item.application_url??'',applied_on:null,status:'interested',notes:'',follow_up_on:null,resume_id:null,opportunity_id:item.id})});if(!response.ok)throw new Error();setSaved(true);setMessage(t('Saved in My Applications as Interested. You have not applied.','Guardado en Mis solicitudes como Me interesa. No has solicitado el puesto.'));
  }catch{setMessage(t('Could not save. Try again. Your résumé is still here.','No se pudo guardar. Inténtalo de nuevo. Tu currículum sigue aquí.'));}finally{setBusy(false);}
 }
 return <div className="opportunity-candidate-actions">
  <details><summary>{t('How your skills connect','Cómo se relacionan tus habilidades')}</summary>{alignment.supported.length?<><p>{t('These skills you confirmed also appear in the job details:','Estas habilidades que confirmaste también aparecen en los detalles del puesto:')}</p><ul>{alignment.supported.map(skill=><li key={skill.name}><strong>{skill.name}</strong>{skill.explanation&&<p>{skill.explanation}</p>}</li>)}</ul></>:<p>{t('No clear skill wording in common yet. Read the duties—you may have experience that is not listed here.','Aún no hay habilidades con palabras en común. Lee las tareas; puedes tener experiencia que no aparece aquí.')}</p>}<p>{t('Check the hours, location and requirements. Shared words do not confirm that you qualify. Nothing is sent to the employer.','Revisa el horario, la ubicación y los requisitos. Las palabras en común no confirman que cumplas los requisitos. No se envía nada al empleador.')}</p></details>
  <button type="button" disabled={busy} onClick={save}>{busy?t('Saving…','Guardando…'):saved?t('Interested ✓','Me interesa ✓'):t('Interested','Me interesa')}</button>
  {introductionsEnabled&&!item.demo&&<p><Link href={`/my-space/introductions?opportunity=${item.id}`}>{t('Review a private introduction','Revisar una presentación privada')} →</Link></p>}
  {safeApply&&<a className="opportunity-apply" href={safeApply} target="_blank" rel="noopener noreferrer">{t('Apply now','Solicitar ahora')} ↗</a>}
  {message&&<p role="status">{message} {saved&&!item.demo&&<Link href="/my-space">{t('View in My Pondroot','Ver en Mi Pondroot')} →</Link>}</p>}
  <dialog ref={dialog} className="opportunity-save-dialog" aria-labelledby={`save-title-${item.id}`}>
   <button type="button" className="save-dialog-close" aria-label={t('Close','Cerrar')} onClick={()=>dialog.current?.close()}>×</button>
   <h2 id={`save-title-${item.id}`}>{t('Keep this opportunity','Guarda esta oportunidad')}</h2>
   <p>{t('Create an account to save openings in My Pondroot. Already have one? Sign in.','Crea una cuenta para guardar puestos en Mi Pondroot. ¿Ya tienes una? Inicia sesión.')}</p>
   <Link className="save-account-link" href="/account?create=1">{t('Create account to save','Crear cuenta para guardar')}</Link>
   <Link href="/account">{t('Sign in','Iniciar sesión')}</Link>
   {safeApply?<a href={safeApply} target="_blank" rel="noopener noreferrer">{t('Apply without an account','Solicitar sin una cuenta')} ↗</a>:<p>{item.demo?t('Sample opportunity. Applications are not open.','Oportunidad de ejemplo. No se aceptan solicitudes.'):t('No direct application link yet. View the opening for instructions.','Aún no hay un enlace directo. Consulta las instrucciones del puesto.')}</p>}
   <button type="button" autoFocus onClick={()=>dialog.current?.close()}>{t('Keep exploring','Seguir explorando')}</button>
  </dialog>
 </div>;
}
