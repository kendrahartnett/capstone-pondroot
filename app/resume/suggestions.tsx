'use client';
import {useEffect,useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {useLanguage} from '../language';
import {AnimatedButton} from '../animated-cta';
import {useResume} from './provider';
import type {Draft} from './model';
import {aiDraftSchema,composeDraft,validateDraftSources,type AiDraft} from './ai-draft';
import './files.css';
import {ResumePaper} from './output';
import {resumeBlocks} from './export-model';

export function Suggestions({introOnly=false,autoStart=false}:{introOnly?:boolean;autoStart?:boolean}){
 const {draft,generation,isCurrent,adopt,update,assistantRequested,consumeAssistantRequest,rememberConfirmedSkills}=useResume();const {es}=useLanguage();const router=useRouter();const t=(en:string,sp:string)=>es?sp:en;
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [available,setAvailable]=useState<boolean|null>(null);
 const [selectedSkills,setSelectedSkills]=useState<Set<number>>(new Set());
 const [followUp,setFollowUp]=useState('');
 const [newFact,setNewFact]=useState('');
 const [proposal,setProposal]=useState<{draft:Draft;source:Draft;generation:number;issues:string[];factIds:string[];skills:AiDraft['skills']}|null>(null);
 const pending=useRef(0),draftHeading=useRef<HTMLHeadingElement>(null),autoStarted=useRef(false);
 useEffect(()=>()=>{pending.current++;},[]);
 useEffect(()=>{const abort=new AbortController();fetch('/api/discover-skills',{cache:'no-store',signal:abort.signal}).then(response=>response.json()).then(result=>{if(!abort.signal.aborted)setAvailable(result.available===true);}).catch(()=>{if(!abort.signal.aborted)setAvailable(false);});return()=>abort.abort();},[]);
 useEffect(()=>{if(proposal){draftHeading.current?.focus();draftHeading.current?.scrollIntoView({block:'start'});}},[proposal]);
 const intro=draft.introduction;
 const facts=introOnly
  ? (intro?.origin==='user'&&intro.text.trim()?[{id:intro.id,revision:1,text:intro.text.trim(),topic:'other' as const,origin:'user_entered' as const}]:[])
  : draft.sourceFacts.filter(f=>f.topic!=='other'&&f.text.trim());
 const total=facts.reduce((n,f)=>n+f.text.length,0);
 const hasContact=facts.some(f=>/[^\s@]+@[^\s@]+\.[^\s@]+|\+?\d[\d\s().-]{7,}\d/.test(f.text));
 const unchanged=proposal&&proposal.source===draft&&proposal.generation===generation;
 async function send(){
  if(!facts.length||facts.length>20||total>12000||hasContact||busy)return;
  const serial=++pending.current,source=draft,sourceGeneration=generation;setBusy(true);setError('');
  let failure='';
  try{
   const response=await fetch('/api/discover-skills',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({schemaVersion:2,requestId:crypto.randomUUID(),task:introOnly?'rewrite':'resume_draft',...(introOnly?{rewrite:{text:facts[0].text,style:'professional'}}:{}),language:es?'es':'en',selectedFacts:facts.map(f=>({factId:f.id,factRevision:f.revision,text:f.text})),sourceContentRevision:draft.contentRevision})});
   if(!response.ok){failure=response.status===429?t('AI help reached its daily limit. Your story is here; continue editing or try tomorrow.','La ayuda de IA llegó al límite diario. Tu historia sigue aquí; continúa editando o intenta mañana.'):response.status===400||response.status===413?t('Check the story examples you chose. You can edit them and retry here.','Revisa los ejemplos que elegiste. Puedes editarlos e intentarlo de nuevo aquí.'):t('AI could not finish this draft. Your story is here; keep building and retry when ready.','La IA no pudo terminar este borrador. Tu historia sigue aquí; continúa creando tu currículum e inténtalo de nuevo cuando quieras.');throw Error('request failed');}const result=aiDraftSchema.parse(await response.json());if(serial!==pending.current||!isCurrent(source,sourceGeneration))return;
   if(!validateDraftSources(result,facts.map(f=>({factId:f.id}))))throw Error('invalid');
   if(introOnly&&(!result.summary||source.sourceFacts.length>=100))throw Error('invalid');
   const evidence=introOnly?facts.map(f=>({...f,id:crypto.randomUUID()})):facts;
   const candidate=introOnly
    ? composeDraft({...source,introduction:undefined,sourceFacts:[...source.sourceFacts,...evidence]}, {summary:{text:result.summary!.text,sourceFactIds:[evidence[0].id]},skills:[],experiences:[],education:[],training:[],unresolvedIssues:[]})
    : composeDraft(source,result);
   setSelectedSkills(new Set());
   setProposal({draft:candidate,source,generation:sourceGeneration,issues:result.unresolvedIssues,factIds:evidence.map(f=>f.id),skills:result.skills});
  }catch{if(serial===pending.current)setError(failure||t('AI could not finish this draft. Your story is here; keep building and retry when ready.','La IA no pudo terminar este borrador. Tu historia sigue aquí; continúa creando tu currículum e inténtalo de nuevo cuando quieras.'));}
  finally{if(serial===pending.current)setBusy(false);}
 }
 // One request for the navigation action; later renders and draft edits never start paid work.
 useEffect(()=>{if(!autoStart||!assistantRequested||available===null||autoStarted.current)return;const timer=setTimeout(()=>{if(autoStarted.current)return;autoStarted.current=true;consumeAssistantRequest();if(available)void send();},0);return()=>clearTimeout(timer);
 // send reads the draft captured when availability resolved for this entry action.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[autoStart,assistantRequested,available]);
 function applyDraft(approved:boolean){if(!proposal||!unchanged||busy)return;const chosen=proposal.skills.filter((_,index)=>selectedSkills.has(index));const selected=new Set(chosen.map(skill=>skill.text));const next={...proposal.draft,skills:proposal.draft.skills.filter(skill=>skill.origin==='user'||selected.has(skill.text))};if(!introOnly)rememberConfirmedSkills(chosen.map(skill=>({name:skill.text,category:skill.category,explanation:skill.explanation})));adopt(next,approved);setProposal(null);if(approved)router.push('/resume/preview');}
 const shownProposal=proposal?{...proposal.draft,skills:proposal.draft.skills.filter(skill=>skill.origin==='user'||proposal.skills.some((item,index)=>selectedSkills.has(index)&&item.text===skill.text))}:null;
 return <section className="discovery-examples" aria-label={t('AI résumé writing','Redacción del currículum con IA')}>{!proposal&&<><h2 id="writing-help-title">{proposal?t('Your résumé draft','Tu borrador de currículum'):t('Ready for a draft?','¿Listo para un borrador?')}</h2>
  <p>{t('AI does the writing. You review your résumé and choose what fits.','La IA escribe. Tú revisas tu currículum y eliges lo que te representa.')}</p></>}
  {available!==false&&<p id={introOnly?'intro-ai-disclosure':'story-ai-disclosure'}>{introOnly?t('This button sends your introduction to Claude (Anthropic) to rewrite it.','Este botón envía tu perfil a Claude (Anthropic) para reescribirlo.'):t('This button sends your saved story examples to Claude (Anthropic) to write your draft. Leave out private details.','Este botón envía los ejemplos guardados de tu historia a Claude (Anthropic) para crear tu borrador. Omite los datos privados.')}</p>}
  {hasContact&&<p role="status">{t('Remove email addresses and phone numbers before using AI.','Quita los correos y números de teléfono antes de usar la IA.')}</p>}
  {!introOnly&&!facts.length&&<p role="status">{t('Start with one task, school experience, or way you helped someone. Add it to your story when you are ready; you can keep editing now.','Comienza con una tarea, una experiencia escolar o una forma en que ayudaste a alguien. Agrégala a tu historia cuando quieras; puedes seguir editando ahora.')}</p>}
  {(facts.length>20||total>12000)&&<p role="status">{t('Shorten your saved story to use AI.','Acorta tu historia guardada para usar la IA.')}</p>}
  {busy&&<p role="status">{t('Writing your draft…','Escribiendo tu borrador…')}</p>}
  {!proposal&&available===true&&<AnimatedButton type="button" aria-describedby={introOnly?'intro-ai-disclosure':'story-ai-disclosure'} disabled={!facts.length||facts.length>20||total>12000||hasContact||busy} onClick={send}>{introOnly?t('Polish my introduction with AI','Mejorar la redacción de mi perfil con IA'):t('Retry AI writing','Reintentar con IA')}</AnimatedButton>}
  {!proposal&&available===false&&<p role="status">{t('AI writing help is unavailable right now. Your work is still here, and you can continue by hand.','La ayuda de escritura con IA no está disponible ahora. Tu trabajo sigue aquí y puedes continuar por tu cuenta.')}</p>}
  {error&&<p role="alert">{error}</p>}
  {!introOnly&&!proposal&&<div className="follow-up"><label className="resume-field">{facts.length?t('What else did you do, learn, or help with? (optional)','¿Qué más hiciste, aprendiste o ayudaste a hacer? (opcional)'):t('What is one thing you have done? Work, learning, and helping others all count.','¿Qué es algo que hayas hecho? El trabajo, el aprendizaje y ayudar a otros cuentan.')}<textarea maxLength={2000} rows={3} value={newFact} onChange={event=>setNewFact(event.target.value)}/></label><button type="button" disabled={!newFact.trim()||draft.sourceFacts.length>=100} onClick={()=>{const text=newFact.trim();update(current=>({...current,sourceFacts:[...current.sourceFacts,{id:crypto.randomUUID(),revision:1,text,topic:'experience',origin:'user_entered'}]}));setNewFact('');}}>{t('Add to my story','Agregar a mi historia')}</button></div>}
  {proposal&&shownProposal&&<div className="complete-draft"><h3 ref={draftHeading} tabIndex={-1}>{t('Your résumé draft','Tu borrador de currículum')}</h3><p>{t('Does this describe you? Read it once. Change anything you need.','¿Esto te describe? Léelo una vez. Cambia lo que necesites.')}</p><ResumePaper blocks={resumeBlocks(shownProposal,es,true)}/>
   {!!proposal.skills.length&&<section className="discovered-skills" aria-labelledby="discovered-skills-title"><h4 id="discovered-skills-title">{t("Look at the skills you've already developed",'Mira las habilidades que ya has desarrollado')}</h4><p>{t('Check each skill that fits. Confirmed skills appear in the preview and transfer into your résumé. You can edit them later.','Marca cada habilidad que te represente. Las habilidades confirmadas aparecerán en la vista previa y pasarán a tu currículum. Podrás editarlas después.')}</p><div className="skill-groups">{(['power','work'] as const).map(category=>{const items=proposal.skills.map((item,index)=>({item,index})).filter(({item})=>item.category===category);return items.length?<section key={category}><h5>{category==='power'?t('Your Power Skills','Tus habilidades personales'):t('Your Work Skills','Tus habilidades de trabajo')}</h5><ul>{items.map(({item,index})=><li key={`${category}-${index}`}><label><input type="checkbox" checked={selectedSkills.has(index)} onChange={event=>setSelectedSkills(current=>{const next=new Set(current);if(event.target.checked)next.add(index);else next.delete(index);return next;})}/><strong>{item.text}</strong></label><span>{item.explanation}</span></li>)}</ul></section>:null;})}</div></section>}
   <details><summary>{t('What this draft is based on','En qué se basa este borrador')}</summary><p>{t('Your existing résumé is kept. New wording comes from the saved examples or the introduction you sent. Pondroot has not independently verified your experience.','Se conserva tu currículum actual. Las nuevas palabras vienen de los ejemplos guardados o el perfil que enviaste. Pondroot no ha verificado tu experiencia de forma independiente.')}</p>{proposal.draft.sourceFacts.filter(f=>proposal.factIds.includes(f.id)).map(f=><p key={f.id}>{f.text}</p>)}</details>
   {!introOnly&&!!proposal.issues.length&&<section className="follow-up" aria-labelledby="follow-up-title"><h4 id="follow-up-title">{t("Let's discover a little more",'Descubramos un poco más')}</h4><p role="status">{proposal.issues.join(' ')}</p><label className="resume-field">{t('Your answer (optional)','Tu respuesta (opcional)')}<textarea maxLength={2000} value={followUp} onChange={event=>setFollowUp(event.target.value)} rows={3}/></label><button type="button" disabled={!followUp.trim()||!unchanged||draft.sourceFacts.length>=100} onClick={()=>{const answer=followUp.trim();update(current=>({...current,sourceFacts:[...current.sourceFacts,{id:crypto.randomUUID(),revision:1,text:answer,topic:'experience',origin:'user_entered'}]}));setFollowUp('');setProposal(null);}}>{t('Add answer and make a new draft','Agregar respuesta y crear otro borrador')}</button><p>{t('You can also continue with this draft without answering.','También puedes continuar con este borrador sin responder.')}</p></section>}
   {!unchanged&&<p role="alert">{t('Your story or résumé changed. Build a new draft to include your changes.','Tu historia o currículum cambió. Crea un nuevo borrador para incluir los cambios.')}</p>}
   <div className="discovery-actions"><AnimatedButton type="button" disabled={!unchanged||busy} onClick={()=>applyDraft(true)}>{t('Looks right — Continue','Está bien — Continuar')}</AnimatedButton><button type="button" disabled={!unchanged||busy} onClick={()=>applyDraft(false)}>{t('Edit my résumé','Editar mi currículum')}</button><button type="button" disabled={busy||!facts.length||hasContact||facts.length>20||total>12000} onClick={send}>{t('Try different wording','Probar otras palabras')}</button></div>
  </div>}
  {!introOnly&&<div className="start-actions"><Link href="/resume/experience">{t('Review or add to my story','Revisar o agregar a mi historia')}</Link></div>}
 </section>;
}
