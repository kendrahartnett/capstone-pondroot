'use client';
import {OpportunityBrowse} from './browse';
import {AnimatedLink} from '../animated-cta';
import Link from 'next/link';
import {useLanguage} from '../language';
import {hasAi} from '../resume/ai-draft';
import {resumeBlocks} from '../resume/export-model';
import {useResume} from '../resume/provider';
import {PartnershipProcess} from './process';
import type {Inventory} from './data';
import './opportunities.css';
export function OpportunityView({inventory}:{inventory:Inventory}){
 const {es}=useLanguage();const t=(en:string,sp:string)=>es?sp:en;
 const {draft,reviewed}=useResume();
 const hasResume=resumeBlocks(draft).some(block=>block.kind!=='heading'&&block.edit!=='Contact');
 const resumeReady=hasResume&&(!hasAi(draft)||reviewed===draft.contentRevision);
 return <main id="main" className="opportunities-page" tabIndex={-1}>
  <section className="opportunities-intro"><p className="eyebrow" lang="en">Rooted Network</p><h1>{t('Your strengths. Your next step.','Tus fortalezas. Tu siguiente paso.')}</h1><p className="opportunities-subline">{t('See what a job involves. Choose what fits your life.','Conoce las tareas de un puesto. Elige lo que se ajuste a tu vida.')}</p><p className="opportunities-invitation">{t('No account needed to explore. You decide what to share.','Explora sin una cuenta. Tú decides qué compartir.')}</p></section>
  <PartnershipProcess demo={inventory.items.some(item=>item.demo)}/>
  <p className="opportunities-clarity">{t('Rooted Network is being prepared for reviewed openings. Pondroot is not a job board and does not promise jobs or interviews.','Rooted Network se está preparando para mostrar puestos revisados. Pondroot no es una bolsa de empleo y no promete trabajos ni entrevistas.')} <Link href="/partner-with-pondroot">{t('Partner with Pondroot','Colabora con Pondroot')} →</Link></p>
  {hasResume&&<section className="opportunities-resume" aria-label={t('Your résumé progress','Tu progreso con el currículum')}><p>{resumeReady?t('Your résumé is ready to use when you find an opening that fits. It stays private unless you choose to share it.','Tu currículum está listo para usar cuando encuentres un puesto adecuado. Sigue siendo privado a menos que decidas compartirlo.'):t('Your résumé work is still here. You can finish reviewing it before using it for an application.','Tu trabajo en el currículum sigue aquí. Puedes terminar de revisarlo antes de usarlo para solicitar un puesto.')}</p><Link href={resumeReady?'/resume/files':'/resume/preview'}>{resumeReady?t('Return to my résumé','Volver a mi currículum'):t('Review my résumé','Revisar mi currículum')} →</Link></section>}
  {inventory.state==='unavailable'?<section className="opportunities-message" role="status"><h2>{t('Opportunities are unavailable right now.','Las oportunidades no están disponibles ahora.')}</h2><p>{t('Please try again later. You can keep getting ready in the meantime.','Vuelve a intentarlo más tarde. Mientras tanto, puedes seguir preparándote.')}</p></section>:inventory.items.length===0?<section className="opportunities-message"><h2>{t('No openings to show yet.','Aún no hay puestos para mostrar.')}</h2><p>{t('We only show openings after they have been reviewed. There are none available here right now. Your résumé and strengths are still valuable; you can keep preparing while the network grows.','Solo mostramos puestos después de revisarlos. No hay ninguno disponible aquí ahora mismo. Tu currículum y tus fortalezas siguen siendo valiosos; puedes seguir preparándote mientras crece la red.')}</p></section>:<OpportunityBrowse items={inventory.items}/>}
  <section className="opportunities-next"><h2>{t('Get ready while you look.','Prepárate mientras buscas.')}</h2><div><AnimatedLink href="/resume/start">{t('Build my résumé','Crear mi currículum')}</AnimatedLink><AnimatedLink href="/learn">{t('Getting Ready for Work','Prepararse para trabajar')}</AnimatedLink></div><p>{t('Seeing an opening does not guarantee an interview or a job.','Ver un puesto no garantiza una entrevista ni un empleo.')}</p></section>
 </main>;
}
