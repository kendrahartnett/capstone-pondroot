'use client';
import {LoadingOverlay} from '../loading-overlay';

import {useEffect,useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {useLanguage} from '../language';
import {useResume} from './provider';
import {removeBasedOnFact,authored,type Draft} from './model';
import {aiDraftSchema,composeDraft,validateDraftSources,type AiDraft} from './ai-draft';
import {VoiceInput} from './voice-input';
import {JourneySteps} from './journey-steps';
import './resume.css';

type Fact = Draft['sourceFacts'][number];
const relevant = (draft:Draft) => draft.sourceFacts.filter(f=>f.topic!=='other'&&f.text.trim());
const signature = (facts:Fact[]) => JSON.stringify(facts.map(f=>[f.id,f.revision,f.text]));
const contactPattern = /[^\s@]+@[^\s@]+\.[^\s@]+|\+?\d[\d\s().-]{7,}\d/;

export function DiscoverSkills() {
  const {draft,update,adopt,generation,pendingAnswer:answer,setPendingAnswer:setAnswer,rememberConfirmedSkills} = useResume();
  const router=useRouter();
  const {es} = useLanguage();
  const [editing,setEditing] = useState<string|null>(null);
  const [editText,setEditText] = useState('');
  const [notice,setNotice] = useState('');
  const [busy,setBusy] = useState(false);
  const [available,setAvailable] = useState<boolean|null>(null);
  const [proposal,setProposal] = useState<{result:AiDraft;signature:string;generation:number}|null>(null);
  const [selected,setSelected] = useState<Set<number>>(new Set());
  const [followUp,setFollowUp] = useState('');
  const [error,setError] = useState('');
  const requestSerial=useRef(0);
  const latest=useRef({draft,generation});
  const resultHeading=useRef<HTMLHeadingElement>(null);
  const powerDialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{latest.current={draft,generation};},[draft,generation]);
  const t = (en:string,spanish:string) => es?spanish:en;
  const facts=relevant(draft);
  const currentSignature=signature(facts);
  const proposalCurrent=!!proposal&&proposal.signature===currentSignature&&proposal.generation===generation&&!answer.trim();
  const tooMuch=facts.length>20||facts.reduce((sum,f)=>sum+f.text.length,0)+answer.length>12000;
  const hasContact=[...facts.map(f=>f.text),answer].some(text=>contactPattern.test(text));
  useEffect(()=>{const controller=new AbortController();fetch('/api/discover-skills',{cache:'no-store',signal:controller.signal}).then(r=>r.json()).then(r=>{if(!controller.signal.aborted)setAvailable(r.available===true);}).catch(()=>{if(!controller.signal.aborted)setAvailable(false);});return()=>controller.abort();},[]);
  useEffect(()=>{if(proposal){if(proposal.result.skills.some(skill=>skill.category==='power'))powerDialog.current?.showModal();resultHeading.current?.focus({preventScroll:true});resultHeading.current?.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}},[proposal]);
  useEffect(()=>()=>{requestSerial.current++;},[]);

  function addAnswer(text:string) {
    const factId=crypto.randomUUID();
    const fact:Fact={id:factId,revision:1,text,topic:'experience',origin:'user_entered'};
    update(current=>({...current,
      additionalSections:[...current.additionalSections.filter(s=>s.id!=='discovery-answers'),{id:'discovery-answers',included:true,heading:es?'Mi experiencia':'My experience',entries:[...(current.additionalSections.find(s=>s.id==='discovery-answers')?.entries??[]),{...authored(text),included:false,sourceRefs:[{factId,factRevision:1}]}]}],
      sourceFacts:[...current.sourceFacts,fact]
    }));
    setAnswer('');
    return fact;
  }

  async function discover() {
    const text=answer.trim();
    if(busy||available!==true||(!text&&!facts.length)||facts.length+(text?1:0)>20||tooMuch||hasContact||draft.sourceFacts.length>=100&&!!text)return;
    const chosen=text?[...facts,addAnswer(text)]:facts;
    const expected=signature(chosen),requestGeneration=generation,serial=++requestSerial.current;
    setBusy(true);setError('');setNotice('');setProposal(null);
    try {
      const response=await fetch('/api/discover-skills',{method:'POST',signal:AbortSignal.timeout(65000),headers:{'Content-Type':'application/json'},body:JSON.stringify({schemaVersion:2,requestId:crypto.randomUUID(),task:'resume_draft',language:es?'es':'en',selectedFacts:chosen.map(f=>({factId:f.id,factRevision:f.revision,text:f.text})),sourceContentRevision:draft.contentRevision+(text?1:0)})});
      if(!response.ok){if(response.status===429){const detail=await response.json().catch(()=>({}));throw new Error(detail?.reason==='client_limit'?t('You have used your AI help for now. Your story is safe; try again in about an hour.','Has usado la ayuda de IA por ahora. Tu historia está guardada; inténtalo de nuevo en aproximadamente una hora.'):t('AI help reached its daily limit. Your story is safe; try again tomorrow.','La ayuda de IA llegó a su límite diario. Tu historia está guardada; inténtalo de nuevo mañana.'));}throw new Error(response.status===400||response.status===413?t('Check your story for contact details or shorten it, then try again.','Revisa si tu historia tiene datos de contacto o acórtala y vuelve a intentarlo.'):t('We could not discover your skills right now. Your words are still here. Try again or continue to the résumé builder.','No pudimos descubrir tus habilidades ahora. Tus palabras siguen aquí. Inténtalo de nuevo o continúa al editor de currículum.'));}
      const result=aiDraftSchema.parse(await response.json());
      if(!validateDraftSources(result,chosen.map(f=>({factId:f.id}))))throw new Error('invalid');
      if(serial!==requestSerial.current)return;
      const current=latest.current;
      if(current.generation!==requestGeneration||signature(relevant(current.draft))!==expected){setError(t('Your story changed while we were working. Select Discover My Skills again to use your latest words.','Tu historia cambió mientras trabajábamos. Selecciona Descubrir mis habilidades otra vez para usar tus palabras más recientes.'));return;}
      setSelected(new Set());
      setProposal({result,signature:expected,generation:requestGeneration});
    } catch(cause) {if(serial===requestSerial.current)setError(cause instanceof Error&&cause.message!=='invalid'&&!cause.message.startsWith('[')?cause.message:t('We could not discover your skills right now. Your words are still here. Try again or continue to the résumé builder.','No pudimos descubrir tus habilidades ahora. Tus palabras siguen aquí. Inténtalo de nuevo o continúa al editor de currículum.'));}
    finally {if(serial===requestSerial.current)setBusy(false);}
  }

  function buildResume() {
    if(!proposal||!proposalCurrent||busy)return;
    const chosen=proposal.result.skills.filter((_,index)=>selected.has(index));
    try {
      const result={...proposal.result,skills:chosen};
      const next=composeDraft(draft,result);
      rememberConfirmedSkills(chosen.map(skill=>({name:skill.text,category:skill.category,explanation:skill.explanation})));
      adopt(next,false);
      router.push('/resume/edit');
    } catch {setError(t('We could not add the AI wording. Your story is safe; continue to the builder and try again there.','No pudimos agregar las palabras de la IA. Tu historia está guardada; continúa al editor e inténtalo allí.'));}
  }

  function saveEdit(id:string) {
    const text=editText.trim();if(!text)return;
    update(current=>{const next=removeBasedOnFact(current,id);const revision=(current.sourceFacts.find(f=>f.id===id)?.revision??0)+1;return {...next,additionalSections:next.additionalSections.map(s=>s.id==='discovery-answers'?{...s,entries:[...s.entries,{...authored(text),included:false,sourceRefs:[{factId:id,factRevision:revision}]}]}:s),sourceFacts:current.sourceFacts.map(fact=>fact.id===id?{...fact,text,revision}:fact)};});
    setEditing(null);setProposal(null);
    setNotice(t('Your example was updated. Wording based on its old version was removed from the résumé.','Se actualizó tu ejemplo. Se quitaron del currículum las palabras basadas en la versión anterior.'));
  }

  return <main id="main" tabIndex={-1} className="tool-page discovery-page">
    <LoadingOverlay onCancel={()=>{requestSerial.current++;setBusy(false);}} active={busy} message={t('Discovering your strengths…','Descubriendo tus fortalezas…')} supportingText={t('We’re uncovering the skills within your experience.','Estamos descubriendo las habilidades de tu experiencia.')}/><JourneySteps current={0}/>
    <h1>{t("Let’s discover your skills","Descubramos tus habilidades")}</h1>
    <p>{t('Talk or type in your own words. Work, learning, caregiving, volunteering, and helping others can all count.','Habla o escribe con tus propias palabras. El trabajo, el aprendizaje, el cuidado de otras personas, el voluntariado y ayudar a otros también cuentan.')}</p>
    <div className="discovery-composer"><label htmlFor="discovery-answer" className="sr-only">{t('Tell us a little about your experience','Cuéntanos un poco sobre tu experiencia')}</label><textarea id="discovery-answer" rows={3} placeholder={t('Tell us a little about your experience…','Cuéntanos un poco sobre tu experiencia…')} maxLength={2000} value={answer} onChange={event=>setAnswer(event.target.value)} /><div className="discovery-composer-actions"><VoiceInput key={`${es?'es':'en'}-${generation}`} compact iconOnly es={es} onTranscript={text=>setAnswer(current=>((current?current+' ':'')+text).slice(0,2000))}/><button type="button" className="discovery-send" title={t("Discover My Skills","Descubrir mis habilidades")} aria-label={t("Discover My Skills","Descubrir mis habilidades")} aria-describedby="story-ai-disclosure" disabled={busy||available!==true||(!answer.trim()&&!facts.length)||facts.length+(answer.trim()?1:0)>20||tooMuch||hasContact||draft.sourceFacts.length>=100&&!!answer.trim()} onClick={()=>void discover()}><span aria-hidden="true">➤</span></button></div></div>
    <p className="discovery-privacy" id="story-ai-disclosure">{t('Discover My Skills sends the words above to Claude (Anthropic). Leave out private details. Voice uses Deepgram for transcription; Pondroot does not save the audio. You decide which suggestions to keep.','Descubrir mis habilidades envía las palabras de arriba a Claude (Anthropic). Omite los datos privados. La voz usa Deepgram para transcribir; Pondroot no guarda el audio. Tú decides qué sugerencias conservar.')}</p>
    <p className="discovery-review-note">{t('Read your words above. Correct anything the microphone got wrong before discovering your skills.','Lee tus palabras arriba. Corrige cualquier error del micrófono antes de descubrir tus habilidades.')}</p>

    {facts.length>0&&<details className="discovery-examples" open><summary>{t('Your story so far','Tu historia hasta ahora')} ({facts.length})</summary><ol>{facts.map((fact,index)=><li key={fact.id}>{editing===fact.id?<><label className="resume-field" htmlFor={`edit-fact-${fact.id}`}><span>{t('Edit example','Editar ejemplo')} {index+1}</span><textarea id={`edit-fact-${fact.id}`} rows={4} maxLength={2000} value={editText} onChange={event=>setEditText(event.target.value)}/></label><div className="discovery-actions"><button type="button" disabled={!editText.trim()} onClick={()=>saveEdit(fact.id)}>{t('Save change','Guardar cambio')}</button><button type="button" onClick={()=>setEditing(null)}>{t('Cancel','Cancelar')}</button></div></>:<><p>{fact.text}</p><div className="discovery-actions"><button type="button" onClick={()=>{setEditing(fact.id);setEditText(fact.text);setNotice('');}}>{t('Edit','Editar')} {index+1}</button><button type="button" onClick={()=>{update(current=>({...removeBasedOnFact(current,fact.id),sourceFacts:current.sourceFacts.filter(item=>item.id!==fact.id)}));setProposal(null);setNotice(t('Example and wording based on it were removed.','Se eliminaron el ejemplo y las palabras basadas en él.'));}}>{t('Remove','Eliminar')} {index+1}</button></div></>}</li>)}</ol></details>}
    {hasContact&&<p role="alert">{t('Remove email addresses and phone numbers from your story before using AI.','Quita los correos y números de teléfono de tu historia antes de usar la IA.')}</p>}
    {(facts.length+(answer.trim()?1:0)>20||tooMuch)&&<p role="alert">{t('Choose fewer or shorter examples to use AI.','Elige menos ejemplos o ejemplos más cortos para usar la IA.')}</p>}
    {available===false&&<p role="status">{t('AI help is unavailable right now. Your words are still here. You can continue to the résumé builder.','La ayuda de IA no está disponible ahora. Tus palabras siguen aquí. Puedes continuar al editor de currículum.')}</p>}
    {notice&&<p role="status">{notice}</p>}{error&&<p role="alert">{error}</p>}
    <dialog ref={powerDialog} className="power-skills-dialog" aria-labelledby="power-skills-title" onClose={()=>resultHeading.current?.focus()}>
      <h2 id="power-skills-title"><span className="power-star" aria-hidden="true">★ </span>{t('Power Skills','Habilidades personales')}</h2>
      <p>{t('Power Skills are strengths you can use in many jobs, like communication, teamwork, and problem-solving. Consider these first when choosing résumé skills that match your real experience.','Las habilidades personales te sirven en muchos empleos, como comunicarte, trabajar en equipo y resolver problemas. Considéralas primero al elegir habilidades que reflejen tu experiencia real.')}</p>
      <button type="button" autoFocus onClick={()=>powerDialog.current?.close()}>{t('Show my skills','Ver mis habilidades')}</button>
    </dialog>
    {proposal&&<section className="discovery-results" aria-labelledby="discovery-results-title"><p className="eyebrow">{t('WHAT YOU BRING','LO QUE APORTAS')}</p><h2 id="discovery-results-title" ref={resultHeading} tabIndex={-1}>{t('Recognize your strengths.','Reconoce tus fortalezas.')}</h2><p className="discovery-acknowledgment">{proposal.result.acknowledgment?.text??(proposal.result.skills[0]?`${t('Your experience matters.','Tu experiencia importa.')} ${proposal.result.skills[0].explanation}`:t('What you shared gives us a place to start. We can keep exploring your experience together.','Lo que compartiste nos da un punto de partida. Podemos seguir explorando tu experiencia.'))}</p><p className="discovery-selection-help">{t('Choose up to 8 skills that best represent you. Supported Power Skills appear first. Your selections will be added to your résumé and can be edited anytime.','Elige hasta 8 habilidades que mejor te representen. Primero aparecen las habilidades personales respaldadas por tu experiencia. Tus selecciones se agregarán a tu currículum y podrás editarlas cuando quieras.')}</p><div className="skill-groups">{(['power','work'] as const).map(category=><section key={category} className={category==='power'?'power-skills-panel':'work-skills-panel'}><h3>{category==='power'&&<span className="power-star" aria-hidden="true">★ </span>}{category==='power'?t('Your Power Skills','Tus habilidades personales'):t('Your Work Skills','Tus habilidades de trabajo')}</h3>{proposal.result.skills.some(skill=>skill.category===category)?<ul>{proposal.result.skills.map((skill,index)=>({skill,index})).filter(({skill})=>skill.category===category).map(({skill,index})=><li key={`${category}-${index}`}><label><input type="checkbox" checked={selected.has(index)} disabled={selected.size>=8&&!selected.has(index)} onChange={event=>setSelected(current=>{const next=new Set(current);if(event.target.checked)next.add(index);else next.delete(index);return next;})}/><strong>{skill.text}</strong></label><span>{skill.explanation}</span></li>)}</ul>:<p>{t('None suggested from these words yet.','Todavía no encontramos ninguna en estas palabras.')}</p>}</section>)}</div>

      {!proposalCurrent&&<p role="alert">{t('Your story changed. Discover your skills again to use your latest words.','Tu historia cambió. Descubre tus habilidades otra vez para usar tus palabras más recientes.')}</p>}
      <p role="status">{selected.size} {selected.size===1?t("skill selected","habilidad elegida"):t("skills selected","habilidades elegidas")}</p>
      <div className="discovery-result-actions"><button type="button" className="discovery-continue" disabled={!proposalCurrent||busy} onClick={buildResume}>{t('Continue','Continuar')} <span aria-hidden="true">→</span></button><Link href="/resume/edit">{t('Continue without AI wording','Continuar sin palabras de IA')}</Link></div>
      {!!proposal.result.unresolvedIssues.length&&<details className="discovery-follow-up"><summary>{t('Add another example (optional)','Agrega otro ejemplo (opcional)')}</summary><p>{proposal.result.unresolvedIssues[0]}</p><label className="resume-field">{t('Your answer (optional)','Tu respuesta (opcional)')}<textarea rows={3} maxLength={2000} value={followUp} onChange={event=>setFollowUp(event.target.value)}/></label><VoiceInput compact es={es} onTranscript={text=>setFollowUp(current=>((current?current+' ':'')+text).slice(0,2000))}/><button type="button" disabled={!followUp.trim()||busy||draft.sourceFacts.length>=100} onClick={()=>{addAnswer(followUp.trim());setFollowUp('');setProposal(null);document.getElementById('discovery-answer')?.focus();}}>{t('Add answer to my story','Agregar respuesta a mi historia')}</button></details>}
    </section>}
    <div className="discovery-next"><p>{t('You can also go straight to the résumé builder. Your story stays with you.','También puedes ir directamente al editor de currículum. Tu historia te acompaña.')}</p><Link href="/resume/edit" onClick={()=>{if(answer.trim()&&draft.sourceFacts.length<100)addAnswer(answer.trim());}}>{t('Write it myself','Escribirlo por mi cuenta')}</Link></div>
  </main>;
}
