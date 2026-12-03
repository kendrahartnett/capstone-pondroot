'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {useLanguage} from '../language';
import {useResume} from './provider';
import {removeBasedOnFact,authored} from './model';
import {VoiceInput} from './voice-input';
import {JourneySteps} from './journey-steps';
import './resume.css';

export function DiscoverSkills() {
  const {draft, update, generation, requestAssistant, pendingAnswer:answer, setPendingAnswer:setAnswer} = useResume();
  const router=useRouter();
  const {es} = useLanguage();
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [notice, setNotice] = useState('');
  const t = (en: string, spanish: string) => es ? spanish : en;
  const facts = draft.sourceFacts;

  function confirm() {
    const text = answer.trim();
    if (!text || facts.length >= 100) return;
    const factId=crypto.randomUUID();
    update(current => ({
      ...current,
      additionalSections: [...current.additionalSections.filter(s=>s.id!=='discovery-answers'),{id:'discovery-answers',included:true,heading:es?'Mi experiencia':'My experience',entries:[...(current.additionalSections.find(s=>s.id==='discovery-answers')?.entries??[]),{...authored(text),included:false,sourceRefs:[{factId,factRevision:1}]}]}],
      sourceFacts: [...current.sourceFacts, {
        id: factId, revision: 1, text, topic: 'experience', origin: 'user_entered'
      }]
    }));
    setAnswer('');
    setNotice(t('Added to your story.', 'Se agregó a tu historia.'));
  }

  function continueWithAi(){if(answer.trim())confirm();requestAssistant();router.push('/resume/edit');}

  function saveEdit(id: string) {
    const text = editText.trim();
    if (!text) return;
    update(current => {const next=removeBasedOnFact(current,id);const revision=(current.sourceFacts.find(f=>f.id===id)?.revision??0)+1;return {...next,additionalSections:next.additionalSections.map(s=>s.id==='discovery-answers'?{...s,entries:[...s.entries,{...authored(text),included:false,sourceRefs:[{factId:id,factRevision:revision}]}]}:s),sourceFacts:current.sourceFacts.map(fact=>fact.id===id?{...fact,text,revision}:fact)};});
    setEditing(null);
    setNotice(t('Your example was updated. Wording based on its old version was removed from the résumé.', 'Se actualizó tu ejemplo. Se quitaron del currículum las palabras basadas en la versión anterior.'));
  }

  return <main id="main" tabIndex={-1} className="tool-page discovery-page">
    <JourneySteps current={0}/>
    <h1>{t('Tell me about yourself', 'Cuéntame sobre ti')}</h1>
    <p>{t('Talk or type in your own words. Your experiences are a great place to start.', 'Habla o escribe con tus propias palabras. Tus experiencias son un buen punto de partida.')}</p>
    <div className="discovery-composer"><label htmlFor="discovery-answer" className="sr-only">{t('Tell us a little about your experience','Cuéntanos un poco sobre tu experiencia')}</label><textarea id="discovery-answer" rows={3} placeholder={t('Tell us a little about your experience…','Cuéntanos un poco sobre tu experiencia…')} maxLength={2000} value={answer} onChange={event => setAnswer(event.target.value)} /><div className="discovery-composer-actions"><VoiceInput key={`${es?'es':'en'}-${generation}`} compact es={es} onTranscript={text=>setAnswer(current=>((current?current+' ':'')+text).slice(0,2000))}/></div></div>
    <details><summary>{t('Need an idea?','¿Necesitas una idea?')}</summary><p>{t('You could start with a task: “I cleaned rooms and changed linens.” Write only what you really did.','Puedes empezar con una tarea: «Limpié habitaciones y cambié las sábanas». Escribe solo lo que realmente hiciste.')}</p></details>
    <button type="button" className="discovery-continue" aria-describedby="story-ai-disclosure" disabled={!answer.trim()&&!facts.length||facts.length>=100&&!!answer.trim()} onClick={continueWithAi}>{t('Use my words in my résumé','Usar mis palabras en mi currículum')} <span aria-hidden="true">→</span></button>
    <p className="discovery-helper">{t('Work, education, everyday responsibilities, and helping others all count. Review any transcribed words before continuing.','El trabajo, la educación, las responsabilidades diarias y ayudar a otras personas también cuentan. Revisa las palabras transcritas antes de continuar.')}</p>
    <p className="discovery-privacy" id="story-ai-disclosure">{t('When you continue, your story examples are sent to Claude (Anthropic) for writing help. Leave out private details. You review suggestions before using them. Voice uses Deepgram for transcription; Pondroot does not save the audio.','Al continuar, tus ejemplos se envían a Claude (Anthropic) para recibir ayuda de redacción. Omite los datos privados. Revisas las sugerencias antes de usarlas. La voz usa Deepgram para transcribir; Pondroot no guarda el audio.')}</p>
    {notice && <p role="status">{notice}</p>}

    {facts.length > 0 && <details className="discovery-examples"><summary>{t('Your story so far', 'Tu historia hasta ahora')} ({facts.length})</summary>
      <ol>{facts.map((fact, index) => <li key={fact.id}>
        {editing === fact.id ? <>
          <label className="resume-field" htmlFor={`edit-fact-${fact.id}`}>
            <span>{t('Edit example', 'Editar ejemplo')} {index + 1}</span>
            <textarea id={`edit-fact-${fact.id}`} rows={4} maxLength={2000} value={editText} onChange={event => setEditText(event.target.value)} />
          </label>
          <div className="discovery-actions">
            <button type="button" disabled={!editText.trim()} onClick={() => saveEdit(fact.id)}>{t('Save change', 'Guardar cambio')}</button>
            <button type="button" onClick={() => setEditing(null)}>{t('Cancel', 'Cancelar')}</button>
          </div>
        </> : <>
          <p>{fact.text}</p>
          <div className="discovery-actions">
            <button type="button" onClick={() => {setEditing(fact.id); setEditText(fact.text); setNotice('');}}>{t('Edit', 'Editar')} {index + 1}</button>
            <button type="button" onClick={() => {
              update(current => ({...removeBasedOnFact(current,fact.id),sourceFacts:current.sourceFacts.filter(item=>item.id!==fact.id)}));
              setNotice(t('Example and wording based on it were removed.', 'Se eliminaron el ejemplo y las palabras basadas en él.'));
            }}>{t('Remove', 'Eliminar')} {index + 1}</button>
          </div>
        </>}
      </li>)}</ol>
    </details>}

    <div className="discovery-next"><p>{t('Review the words above, then choose “Use my words in my résumé” to continue.','Revisa las palabras arriba y elige «Usar mis palabras en mi currículum» para continuar.')}</p><Link href="/resume/edit">{t('Write it myself','Escribirlo por mi cuenta')}</Link></div>

  </main>;
}
