'use client';
import Link from 'next/link';
import {useText} from '../../language';
import '../rn4.css';
import './interview.css';

const questions=[
 {number:'01',en:'Tell me about yourself',es:'Cuéntame sobre ti',help:'Name work, learning, or responsibilities you have done. Share one strength and why this role interests you.',helpEs:'Menciona trabajos, aprendizajes o responsabilidades que hayas tenido. Comparte una fortaleza y por qué te interesa este puesto.'},
 {number:'02',en:'Tell me about a task you did well',es:'Cuéntame sobre una tarea que hiciste bien',help:'Choose a real task. What needed to be done? What did you do? What happened? It is fine if you do not know a measured result.',helpEs:'Elige una tarea real. ¿Qué había que hacer? ¿Qué hiciste? ¿Qué pasó? No necesitas conocer un resultado medido.'},
 {number:'03',en:'How do you handle a problem at work?',es:'¿Cómo manejas un problema en el trabajo?',help:'Think of a real problem from work, school, volunteering, or helping someone. Describe what you did and what you learned.',helpEs:'Piensa en un problema real del trabajo, la escuela, el voluntariado o al ayudar a alguien. Describe qué hiciste y qué aprendiste.'},
 {number:'04',en:'Why are you interested in this job?',es:'¿Por qué te interesa este empleo?',help:'Read the job description. Mention a task you want to do or a skill you have used that fits the role.',helpEs:'Lee la descripción del empleo. Menciona una tarea que quieras hacer o una habilidad que hayas usado y que se relacione con el puesto.'},
 {number:'05',en:'How have you worked with other people?',es:'¿Cómo has trabajado con otras personas?',help:'A small example counts: sharing a task, listening, helping someone learn, or resolving a misunderstanding.',helpEs:'Un ejemplo pequeño cuenta: compartir una tarea, escuchar, ayudar a alguien a aprender o resolver un malentendido.'},
 {number:'06',en:'What would you like to ask the employer?',es:'¿Qué te gustaría preguntarle al empleador?',help:'You could ask what a typical day looks like, how training works, or what success in the role means.',helpEs:'Podrías preguntar cómo es un día típico, cómo funciona la capacitación o qué significa hacer bien este trabajo.'}
];

export default function InterviewPracticePage(){
 const t=useText();
 return <main id="main" tabIndex={-1} className="rn4-page interview-page">
  <Link className="back" href="/learn">← {t('Getting Ready for Work','Prepararse para trabajar')}</Link>
  <header className="interview-hero"><p className="eyebrow">{t('Interview preparation','Preparación para entrevistas')}</p><h1>{t('Practice for an interview','Practica para una entrevista')}</h1><p>{t('You do not need a perfect answer. Pick one question, think of something you really did, and practice saying it in your own words.','No necesitas una respuesta perfecta. Elige una pregunta, piensa en algo que realmente hiciste y practica decirlo con tus propias palabras.')}</p></header>
  <section className="interview-guidance interview-answer-card" aria-labelledby="interview-start">
   <h2 id="interview-start">{t('A simple way to answer interview questions','Una forma sencilla de responder preguntas de entrevista')}</h2>
   <p>{t('Think of one experience and explain it in three parts.','Piensa en una experiencia y explícala en tres partes.')}</p>
   <ol>
    <li><strong>{t('What was happening?','¿Qué estaba pasando?')}</strong> {t('Give a little background.','Da un poco de contexto.')}</li>
    <li><strong>{t('What did you do?','¿Qué hiciste?')}</strong> {t('Describe the steps you took.','Describe los pasos que seguiste.')}</li>
    <li><strong>{t('What happened next, or what did you learn?','¿Qué pasó después o qué aprendiste?')}</strong> {t('Share the outcome if you know it. It’s okay to leave this part out if you’re unsure.','Comparte el resultado si lo conoces. Puedes omitir esta parte si no estás seguro/a.')}</li>
   </ol>
   <p>{t('You can use an example from paid work, school, volunteering, caregiving, or everyday life. Choose something true to your experience.','Puedes usar un ejemplo del trabajo remunerado, la escuela, el voluntariado, los cuidados o la vida diaria. Elige algo que realmente hayas vivido.')}</p>
   <Link href="/learn/interview/practice" className="interview-practice-together">{t("Let's practice together","Practiquemos juntos")}</Link>
  </section>
  <section className="interview-questions" aria-labelledby="practice-questions"><h2 id="practice-questions">{t('Choose a question to practice','Elige una pregunta para practicar')}</h2><p>{t('Say your answer aloud or write it on paper. Pondroot does not record or save answers on this page.','Responde en voz alta o escríbelo en papel. Pondroot no graba ni guarda respuestas en esta página.')}</p><div className="interview-question-grid">{questions.map(question=><article key={question.number} className="interview-question"><span className="interview-number" aria-hidden="true">{question.number}</span><h3>{t(question.en,question.es)}</h3><p>{t(question.help,question.helpEs)}</p></article>)}</div></section>
  <section className="interview-guidance" aria-labelledby="interview-extra"><h2 id="interview-extra">{t('If a question feels difficult','Si una pregunta te resulta difícil')}</h2><p>{t('It is okay to pause and ask for a moment to think. Keep your answer brief and honest. You do not need to share private history or explain every gap in paid work. If asked about a gap, you can give a short truthful answer and return to what you can bring to the job.','Puedes hacer una pausa y pedir un momento para pensar. Responde de forma breve y sincera. No tienes que compartir tu historia privada ni explicar cada período sin trabajo remunerado. Si te preguntan por un período sin empleo, puedes responder brevemente con la verdad y volver a hablar de lo que puedes aportar.')}</p><p>{t('An interview is also your chance to learn whether the job is right for you.','La entrevista también es una oportunidad para saber si el empleo es adecuado para ti.')}</p></section>
  <div className="interview-end"><Link href="/resume/start">{t('Return to my résumé','Volver a mi currículum')} →</Link><Link href="/learn#help">{t('Find more support','Encontrar más apoyo')} →</Link></div>
 </main>;
}
