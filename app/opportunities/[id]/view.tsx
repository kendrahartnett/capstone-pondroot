'use client';
import {AnimatedLink} from '../../animated-cta';
import Link from 'next/link';
import {useLanguage} from '../../language';
import type {PublicOpportunity} from '../data';
export function OpportunityDetail({item}:{item:PublicOpportunity}){
 const {es}=useLanguage();const t=(en:string,sp:string)=>es?sp:en;
 return <main id="main" className="tool-page" tabIndex={-1}><Link className="back" href="/opportunities">{t('← All opportunities','← Todas las oportunidades')}</Link><div className="tool-panel"><p className="eyebrow" lang="en">Rooted Network</p><h1>{item.title}</h1><p>{item.organization} · {item.location}</p><p>{t('Pay','Pago')}: {item.compensation}</p><h2>{t('What the work involves','Qué incluye el trabajo')}</h2><p>{item.duties}</p><h2>{t('What you need','Qué necesitas')}</h2><p>{item.requirements}</p><h2>{t('Background check','Verificación de antecedentes')}</h2><p>{item.background_policy}</p><h2>{t('How to apply','Cómo solicitar el puesto')}</h2><p>{item.application_process}</p>{item.application_url&&<AnimatedLink href={item.application_url} target="_blank" rel="noopener noreferrer">{t('Open application (new tab)','Abrir solicitud (nueva pestaña)')}</AnimatedLink>}<p>{t('Reviewed','Revisado')}: {new Date(item.reviewed_at).toLocaleDateString(es?'es-US':'en-US')} · {t('Expires','Vence')}: {new Date(item.expires_at).toLocaleDateString(es?'es-US':'en-US')}</p><p>{t('Pondroot reviews listings, but an opening does not guarantee an interview or a job.','Pondroot revisa los anuncios, pero un puesto no garantiza una entrevista ni un empleo.')}</p></div></main>;
}
