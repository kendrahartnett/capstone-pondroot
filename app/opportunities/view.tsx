'use client';
import {AnimatedLink} from '../animated-cta';
import Link from 'next/link';
import {useLanguage} from '../language';
import type {Inventory} from './data';
import './opportunities.css';
export function OpportunityView({inventory}:{inventory:Inventory}){
 const {es}=useLanguage();const t=(en:string,sp:string)=>es?sp:en;
 return <main id="main" className="opportunities-page" tabIndex={-1}>
  <section className="opportunities-intro"><p className="eyebrow" lang="en">Rooted Network</p><h1>{t('Find a path to work.','Encuentra un camino al empleo.')}</h1><p>{t('Explore opportunities from organizations Pondroot has reviewed. Every opening here must be current.','Explora oportunidades de organizaciones revisadas por Pondroot. Cada puesto debe estar vigente.')}</p></section>
  {inventory.state==='unavailable'?<section className="opportunities-message" role="status"><h2>{t('Opportunities are unavailable right now.','Las oportunidades no están disponibles ahora.')}</h2><p>{t('Please try again later. You can keep getting ready in the meantime.','Vuelve a intentarlo más tarde. Mientras tanto, puedes seguir preparándote.')}</p></section>:inventory.items.length===0?<section className="opportunities-message"><h2>{t('No openings to show yet.','Aún no hay puestos para mostrar.')}</h2><p>{t('We only show openings after they have been reviewed. There are none available here right now.','Solo mostramos puestos después de revisarlos. No hay ninguno disponible aquí ahora mismo.')}</p></section>:<section aria-label={t('Current opportunities','Oportunidades actuales')} className="opportunities-list">{inventory.items.map(item=><article className="opportunity-card" key={item.id}><p className="eyebrow">{item.organization}</p><h2>{item.title}</h2><p>{item.location} · {item.compensation}</p><p>{t('Reviewed','Revisado')}: {new Date(item.reviewed_at).toLocaleDateString(es?'es-US':'en-US')}</p><p>{t('Expires','Vence')}: {new Date(item.expires_at).toLocaleDateString(es?'es-US':'en-US')}</p><Link href={`/opportunities/${item.id}`}>{t('View opening','Ver puesto')}</Link></article>)}</section>}
  <section className="opportunities-next"><h2>{t('Get ready while you look.','Prepárate mientras buscas.')}</h2><div><AnimatedLink href="/resume/start">{t('Build my résumé','Crear mi currículum')}</AnimatedLink><AnimatedLink href="/learn">{t('Getting Ready for Work','Prepararse para trabajar')}</AnimatedLink></div><p>{t('Seeing an opening does not guarantee an interview or a job.','Ver un puesto no garantiza una entrevista ni un empleo.')}</p></section>
 </main>;
}
