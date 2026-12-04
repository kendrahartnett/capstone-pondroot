'use client';
import Link from 'next/link';
import {useText} from '../../language';
import {JourneySteps} from '../journey-steps';
import {FileActions} from '../output';
import {DraftFiles} from '../files';
import '../resume.css';
import '../files.css';

export default function FilesPage(){const t=useText();return <main id="main" tabIndex={-1} className="resume-page files-page"><JourneySteps current={3}/><h1>{t('Ready for your next step?','¿Listo para tu próximo paso?')}</h1><p>{t('Download, print, or save your résumé. You can return to editing whenever you need.','Descarga, imprime o guarda tu currículum. Puedes volver a editarlo cuando lo necesites.')}</p><FileActions/><section className="files-draft"><DraftFiles/></section><section className="files-next-step" aria-labelledby="files-next-step-title"><h2 id="files-next-step-title">{t('Keep going at your own pace','Sigue adelante a tu ritmo')}</h2><p>{t('See how Rooted Network is preparing future connections, or create an account if you want to save your résumé online. There are no verified openings yet.','Conoce cómo Rooted Network prepara futuras conexiones, o crea una cuenta si quieres guardar tu currículum en línea. Aún no hay vacantes verificadas.')}</p><div className="review-next"><Link className="review-next-primary" href="/opportunities">{t('Explore Rooted Network','Explorar Rooted Network')}</Link><Link href="/account?create=1">{t('Create an account','Crear una cuenta')}</Link></div></section><div className="review-next"><Link href="/resume/preview">{t('Back to review','Volver a revisión')}</Link><Link href="/learn">{t('Explore job preparation resources','Explorar recursos de preparación para el empleo')}</Link></div></main>}
