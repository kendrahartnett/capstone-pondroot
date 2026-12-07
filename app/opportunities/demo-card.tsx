'use client';

import {CandidateOpportunityActions} from './candidate-actions';
import {useRef} from 'react';
import {useLanguage} from '../language';
import type {PublicOpportunity} from './data';

export function DemoOpportunityCard({item}:{item:PublicOpportunity}) {
 const dialog=useRef<HTMLDialogElement>(null);
 const {es}=useLanguage();const t=(en:string,sp:string)=>es?sp:en;
 const copy=es&&item.demo_es?item.demo_es:item;
 return <article className="opportunity-card demo-opportunity">
  <button type="button" className="demo-card-trigger" onClick={()=>dialog.current?.showModal()} aria-haspopup="dialog">
   <span className="demo-label">{t('Demo Opportunity — fictional','Oportunidad de demostración — ficticia')}</span>
   <h2>{copy.title}</h2><p>{copy.organization}</p>
   <p>{copy.location} · {es?item.demoDetails?.scheduleEs:item.demoDetails?.schedule}</p>
   <p className="opportunity-pay">{copy.compensation}</p><p>{copy.duties}</p><ul className="opportunity-skills" aria-label={t('Skills used in this example role','Habilidades de este puesto de ejemplo')}>{(es?item.demoDetails?.skillsEs:item.demoDetails?.skills)?.map(skill=><li key={skill}>{skill}</li>)}</ul>
   <span className="demo-card-action">{t('View Opportunity','Ver oportunidad')} →</span>
  </button>
  <CandidateOpportunityActions item={item}/>
  <dialog ref={dialog} className="opportunity-dialog" aria-labelledby={`demo-title-${item.id}`}>
   <button type="button" className="demo-modal-close" aria-label={t('Close opportunity details','Cerrar detalles de la oportunidad')} onClick={()=>dialog.current?.close()}>×</button>
   <header className="opportunity-modal-header"><p className="demo-label">{t('Fictional demo — no applications','Demostración ficticia — sin solicitudes')}</p>
   <h2 id={`demo-title-${item.id}`}>{copy.title}</h2><p>{copy.organization}</p>
   <p>{copy.location} · {copy.compensation}</p></header>
   <h3>{t('About this example role','Sobre este puesto de ejemplo')}</h3>
   <p>{copy.duties} {t('All details are illustrative.','Todos los detalles son ilustrativos.')}</p>

   <h3>{t('Desired skills and basic qualifications','Habilidades deseadas y requisitos básicos')}</h3><p>{copy.requirements}</p>
   <h3>{t('Employment and example schedule','Empleo y horario de ejemplo')}</h3>
   <p>{es?item.demoDetails?.scheduleEs:item.demoDetails?.schedule}</p>
   <h3>{t('Learning on the job','Aprender en el trabajo')}</h3><p>{es?item.demoDetails?.trainingEs:item.demoDetails?.training}</p><h3>{t('Before you apply','Antes de solicitar')}</h3><p>{copy.background_policy}</p><p>{copy.application_process}</p><p>{t('This employer is fictional, has not been reviewed or verified, and is not a Pondroot partner. No information is collected or shared through this demo.','Este empleador es ficticio, no ha sido revisado ni verificado y no es socio de Pondroot. Esta demostración no recopila ni comparte información.')}</p>
   <div className="demo-modal-actions"><button type="button" disabled aria-describedby={`demo-apply-${item.id}`}>{t('Apply now','Solicitar ahora')}</button>
   <button type="button" autoFocus onClick={()=>dialog.current?.close()}>{t('Back to opportunities','Volver a oportunidades')}</button>
   </div><p id={`demo-apply-${item.id}`} className="demo-apply-note">{t('Demo only — applications are not available.','Solo demostración — no se aceptan solicitudes.')}</p>
  </dialog>
 </article>;
}
