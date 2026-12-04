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
  const { draft, reviewed, confirmedSkills } = useResume();
  const hasResume = resumeBlocks(draft).some((block) => block.kind !== 'heading' && block.edit !== 'Contact');
  const finished = hasResume && (!hasAi(draft) || reviewed === draft.contentRevision);

  return (
    <main id="main" tabIndex={-1} className="resume-page files-page">
      <JourneySteps current={3} />
      {finished ? (
        <section className="resume-completion" aria-labelledby="resume-completion-title">
          <p className="eyebrow">{t('YOUR NEXT STEP', 'TU PRÓXIMO PASO')}</p>
          <h1 id="resume-completion-title">
            {t("You're ready for your next chapter.", 'Estás listo para tu próximo capítulo.')}
          </h1>
          <p>
            {confirmedSkills.length
              ? t(
                  "You've discovered your strengths and created a résumé that reflects what you bring to the workforce. Now, let's turn those strengths into meaningful opportunities.",
                  'Descubriste tus fortalezas y creaste un currículum que muestra lo que puedes aportar al mundo laboral. Ahora, demos el siguiente paso hacia nuevas oportunidades.'
                )
              : t(
                  "You've created a résumé that reflects your experience. Now you can take the next step toward work.",
                  'Creaste un currículum que muestra tu experiencia. Ahora puedes dar el siguiente paso hacia el empleo.'
                )}
          </p>
          <p>
            {t(
              'Explore Rooted Network for reviewed openings when they become available. No job, interview, or employer connection is promised.',
              'Explora Rooted Network para ver puestos revisados cuando estén disponibles. No se promete un empleo, una entrevista ni una conexión con un empleador.'
            )}
          </p>
          <Link className="resume-opportunities-cta" href="/opportunities">
            {t('Find My Opportunities', 'Encontrar mis oportunidades')} <span aria-hidden="true">→</span>
          </Link>
          <p className="resume-completion-privacy">
            {t(
              'Your résumé stays with you. Opening Rooted Network does not share it with employers.',
              'Tu currículum sigue contigo. Abrir Rooted Network no lo comparte con empleadores.'
            )}
          </p>
        </section>
      ) : (
        <>
          <h1>{t('Ready for your next step?', '¿Listo para tu próximo paso?')}</h1>
          <p>
            {t(
              'Review your résumé, then download, print, or save it. You can return to editing whenever you need.',
              'Revisa tu currículum y luego descárgalo, imprímelo o guárdalo. Puedes volver a editarlo cuando lo necesites.'
            )}
          </p>
        </>
      )}
      <FileActions />
      <section className="files-draft"><DraftFiles /></section>
      <div className="review-next">
        <Link href="/resume/preview">{t('Back to review', 'Volver a revisión')}</Link>
        <Link href="/resume/edit">{t('Edit my résumé', 'Editar mi currículum')}</Link>
        <Link href="/account?create=1">{t('Create an account to save online', 'Crear una cuenta para guardar en línea')}</Link>
      </div>
    </main>
  );
}
