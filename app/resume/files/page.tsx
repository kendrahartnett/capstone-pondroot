'use client';

import Link from 'next/link';
import { useText } from '../../language';
import { hasAi } from '../ai-draft';
import { resumeBlocks } from '../export-model';
import { DraftFiles } from '../files';
import { JourneySteps } from '../journey-steps';
import { FileActions } from '../output';
import { useResume } from '../provider';
import '../resume.css';
import '../files.css';

export default function FilesPage() {
  const t = useText();
  const { draft, reviewed } = useResume();
  const hasResume = resumeBlocks(draft).some((block) => block.kind !== 'heading' && block.edit !== 'Contact');
  const finished = hasResume && (!hasAi(draft) || reviewed === draft.contentRevision);

  return (
    <main id="main" tabIndex={-1} className="resume-page files-page">
      <JourneySteps current={3} />
      <h1>{finished?t('Your résumé is ready','Tu currículum está listo'):t('Review before downloading or printing','Revisa antes de descargar o imprimir')}</h1>
      {finished ? <FileActions /> : <p>{t('Review or edit your résumé to get it ready.','Revisa o edita tu currículum para prepararlo.')}</p>}
      <section className="files-draft"><p>{t('Keep an editable file you can open again in Pondroot.','Guarda un archivo editable que puedas volver a abrir en Pondroot.')}</p><DraftFiles /></section>
      {finished&&<section className="resume-completion">
        <Link className="resume-opportunities-cta" href="/opportunities">{t('Explore Rooted Network','Explorar Rooted Network')} →</Link>
        <p>{t('Opening Rooted Network leaves your résumé private.','Tu currículum sigue siendo privado al abrir Rooted Network.')}</p>
      </section>}
      <div className="review-next">
        <Link href="/resume/preview">{t('Back to review', 'Volver a revisión')}</Link>
        <Link href="/resume/edit">{t('Edit my résumé', 'Editar mi currículum')}</Link>
      </div>
    </main>
  );
}
