'use client';
import Link from 'next/link';
import {useText} from '../../language';
import {JourneySteps} from '../journey-steps';
import {FileActions} from '../output';
import {DraftFiles} from '../files';
import '../resume.css';
import '../files.css';

export default function FilesPage(){const t=useText();return <main id="main" tabIndex={-1} className="resume-page files-page"><JourneySteps current={3}/><h1>{t('Ready for your next step?','¿Listo para tu próximo paso?')}</h1><p>{t('Download, print, or save your résumé. You can return to editing whenever you need.','Descarga, imprime o guarda tu currículum. Puedes volver a editarlo cuando lo necesites.')}</p><FileActions/><section className="files-draft"><DraftFiles/></section><div className="review-next"><Link href="/resume/preview">{t('Back to review','Volver a revisión')}</Link><Link href="/learn">{t('Explore job preparation resources','Explorar recursos de preparación para el empleo')}</Link></div></main>}
