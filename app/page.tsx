'use client';
import {AnimatedLink} from './animated-cta';
import {useResume} from './resume/provider';
import {useLanguage} from './language';
import Link from 'next/link';
export default function Home() {
 const {draft}=useResume(); const {es}=useLanguage();
 const t=(en:string,sp:string)=>es?sp:en;
 return <main id="main" tabIndex={-1}>
 <section className="hero rooted-hero" aria-labelledby="welcome"><div className="hero-copy">
 <h1 id="welcome">{t('Your experience matters.','Tu experiencia cuenta.')}</h1>
 <p className="intro">{t('Show employers what you can do.','Muestra lo que sabes hacer.')}</p>
 <AnimatedLink href="/resume/start">{draft.contentRevision?t('Continue my résumé','Seguir con mi currículum'):t('Start your journey here','Empieza tu camino aquí')}</AnimatedLink>
 <Link className="direct" href="/resume/edit">{t('Write it myself','Escribirlo por mi cuenta')}</Link>
 <p className="preview-note">{t('No account needed.','No necesitas una cuenta.')}</p>
 </div></section>
 <section className="network-section" id="rooted-network"><p className="eyebrow" lang="en">Rooted Network</p><h2>{t('A path to work.','Un camino al empleo.')}</h2><p>{t('Rooted Network is where reviewed job opportunities will appear when they are verified. Right now it is being prepared, so there are no listings yet.','Rooted Network es donde aparecerán oportunidades de empleo revisadas cuando se verifiquen. Por ahora se está preparando y todavía no hay puestos publicados.')}</p><p>{t('Pondroot helps you prepare. It is not a job board and does not promise jobs, interviews, or openings.','Pondroot te ayuda a prepararte. No es una bolsa de empleo y no promete trabajos, entrevistas ni puestos disponibles.')}</p><Link href="/opportunities">{t('Explore Rooted Network','Explorar Rooted Network')}</Link></section>
 <section className="next-steps" aria-labelledby="steps"><h2 id="steps">{t('Need help?','¿Necesitas ayuda?')}</h2><div className="cards">
 <article className="card"><h3>{t('What You Need to Get Hired','Lo que necesitas para empezar a trabajar')}</h3><p>{t('Learn what you may need for work.','Conoce qué documentos podrías necesitar.')}</p><AnimatedLink href="/documents">{t('What You Need to Get Hired','Lo que necesitas para empezar a trabajar')}</AnimatedLink></article>
 <article className="card"><h3>{t('Getting Ready for Work','Prepararse para trabajar')}</h3><p>{t('Learn about ATS and applying online.','Conoce los sistemas ATS y cómo solicitar empleo en línea.')}</p><AnimatedLink href="/learn">{t('Explore hiring','Conocer el proceso')}</AnimatedLink></article></div>
 <details className="help"><summary>{t('Will my work be saved?','¿Se guarda mi trabajo?')}</summary><p>{t("Your unfinished résumé is kept in this browser for up to 24 hours unless you clear it. When you return, you can choose to restore it. If you use a shared computer, clear your work before leaving and choose ‘This isn't my work’ if you see someone else's résumé. Browser storage can be cleared or blocked, so download an editable draft to keep your own copy.",'Tu currículum sin terminar se guarda en este navegador hasta por 24 horas, a menos que lo borres. Cuando regreses, podrás elegir si quieres recuperarlo. Si usas una computadora compartida, borra tu trabajo antes de irte y elige «Este trabajo no es mío» si ves el currículum de otra persona. El almacenamiento del navegador se puede borrar o bloquear; descarga un borrador editable para conservar una copia.')}</p></details>
 </section></main>;
}
