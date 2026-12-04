'use client';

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
   <p>{copy.location} · {t('Full-time · Entry-level','Tiempo completo · Nivel inicial')}</p>
   <p>{copy.compensation}</p><p>{copy.duties}</p>
   <span className="demo-card-action">{t('View Opportunity','Ver oportunidad')} →</span>
  </button>
  <dialog ref={dialog} className="opportunity-dialog" aria-labelledby={`demo-title-${item.id}`}>
   <button type="button" className="demo-modal-close" aria-label={t('Close opportunity details','Cerrar detalles de la oportunidad')} onClick={()=>dialog.current?.close()}>×</button>
   <p className="demo-label">{t('Fictional demo — no applications','Demostración ficticia — sin solicitudes')}</p>
   <h2 id={`demo-title-${item.id}`}>{copy.title}</h2><p>{copy.organization}</p>
   <p>{copy.location} · {copy.compensation}</p>
   <h3>{t('About this example role','Sobre este puesto de ejemplo')}</h3>
   <p>{copy.duties} {t('All details are illustrative.','Todos los detalles son ilustrativos.')}</p>
   <h3>{t('Responsibilities','Responsabilidades')}</h3><p>{copy.duties}</p>
   <h3>{t('Desired skills and basic qualifications','Habilidades deseadas y requisitos básicos')}</h3><p>{copy.requirements}</p>
   <h3>{t('Employment and example schedule','Empleo y horario de ejemplo')}</h3>
   <p>{t('Full-time. Example: 35–40 hours per week with morning, afternoon, or weekend shifts.','Tiempo completo. Ejemplo: 35–40 horas por semana con turnos de mañana, tarde o fin de semana.')}</p>
   <p>{t('This employer is fictional, has not been reviewed or verified, and is not a Pondroot partner. No information is collected or shared through this demo.','Este empleador es ficticio, no ha sido revisado ni verificado y no es socio de Pondroot. Esta demostración no recopila ni comparte información.')}</p>
   <div className="demo-modal-actions"><button type="button" disabled aria-describedby={`demo-apply-${item.id}`}>{t('Apply now','Solicitar ahora')}</button>
   <button type="button" autoFocus onClick={()=>dialog.current?.close()}>{t('Back to opportunities','Volver a oportunidades')}</button>
   </div><p id={`demo-apply-${item.id}`} className="demo-apply-note">{t('Demo only — applications are not available.','Solo demostración — no se aceptan solicitudes.')}</p>
  </dialog>
 </article>;
}
