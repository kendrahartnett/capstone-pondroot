'use client';
import {LoadingOverlay} from '../loading-overlay';
import {useEffect,useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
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
 const [busy,setBusy]=useState(false),[writeAfterStory,setWriteAfterStory]=useState(false);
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
 const newFactHasContact=/[^\s@]+@[^\s@]+\.[^\s@]+|\+?\d[\d\s().-]{7,}\d/.test(newFact);
 const unchanged=proposal&&proposal.source===draft&&proposal.generation===generation;
 async function send(){
  if(!facts.length||facts.length>20||total>12000||hasContact||busy)return;
  const serial=++pending.current,source=draft,sourceGeneration=generation;setBusy(true);setError('');
  let failure='';
  try{
   const response=await fetch('/api/discover-skills',{method:'POST',signal:AbortSignal.timeout(65000),headers:{'Content-Type':'application/json'},body:JSON.stringify({schemaVersion:2,requestId:crypto.randomUUID(),task:introOnly?'rewrite':'resume_draft',...(introOnly?{rewrite:{text:facts[0].text,style:'professional'}}:{}),language:es?'es':'en',selectedFacts:facts.map(f=>({factId:f.id,factRevision:f.revision,text:f.text})),sourceContentRevision:draft.contentRevision})});
   if(!response.ok){const detail=response.status===429?await response.json().catch(()=>({})):null;failure=response.status===429?detail?.reason==='client_limit'?t('You have used your writing help for now. You can keep working by hand, or try again in about an hour.','Has usado tu ayuda para escribir por ahora. Puedes seguir por tu cuenta o intentar de nuevo en aproximadamente una hora.'):t('Writing help has reached its daily limit. You can keep working by hand, and it will be available again tomorrow.','La ayuda para escribir llegó a su límite diario. Puedes seguir por tu cuenta y estará disponible de nuevo mañana.'):response.status===400||response.status===413?t('Check the story examples you chose. You can edit them and retry here.','Revisa los ejemplos que elegiste. Puedes editarlos e intentarlo de nuevo aquí.'):t('AI could not finish this draft. Your story is here; keep building and retry when ready.','La IA no pudo terminar este borrador. Tu historia sigue aquí; continúa creando tu currículum e inténtalo de nuevo cuando quieras.');throw Error('request failed');}const result=aiDraftSchema.parse(await response.json());if(serial!==pending.current||!isCurrent(source,sourceGeneration))return;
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
 useEffect(()=>{if(!writeAfterStory)return;const timer=setTimeout(()=>{setWriteAfterStory(false);void send();},0);return()=>clearTimeout(timer);
 // The user's button press is the only trigger; wait one render for the saved story fact.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[writeAfterStory,draft.sourceFacts.length]);
 function writeWithLatestStory(){const text=newFact.trim();if(text){if(draft.sourceFacts.length>=100||facts.length>=20||newFactHasContact)return;update(current=>({...current,sourceFacts:[...current.sourceFacts,{id:crypto.randomUUID(),revision:1,text,topic:'experience',origin:'user_entered'}]}));setNewFact('');setWriteAfterStory(true);}else void send();}
 function applyDraft(approved:boolean){if(!proposal||!unchanged||busy)return;const chosen=proposal.skills.filter((_,index)=>selectedSkills.has(index));const selected=new Set(chosen.map(skill=>skill.text));const next={...proposal.draft,skills:proposal.draft.skills.filter(skill=>skill.origin==='user'||selected.has(skill.text))};if(!introOnly)rememberConfirmedSkills(chosen.map(skill=>({name:skill.text,category:skill.category,explanation:skill.explanation})));adopt(next,approved);setProposal(null);if(approved)router.push('/resume/preview');}
 const WritingButton=introOnly?'button':AnimatedButton;
 const shownProposal=proposal?{...proposal.draft,skills:proposal.draft.skills.filter(skill=>skill.origin==='user'||proposal.skills.some((item,index)=>selectedSkills.has(index)&&item.text===skill.text))}:null;
 return <section className="editor-ai-assistant" aria-label={t('AI résumé writing','Redacción del currículum con IA')}><LoadingOverlay onCancel={()=>{pending.current++;setBusy(false);}} active={busy} message={introOnly?t('Refining your words…','Mejorando tus palabras…'):t('Preparing your résumé…','Preparando tu currículum…')}/>{!proposal&&<><h2 id="writing-help-title">{t('Write from your story','Escribir a partir de tu historia')}</h2>
  <p>{t('Share one thing you did. AI can suggest wording; you decide what to keep.','Comparte algo que hayas hecho. La IA puede sugerir palabras; tú decides qué conservar.')}</p></>}
  {hasContact&&<p role="status">{t('Remove email addresses and phone numbers before using AI.','Quita los correos y números de teléfono antes de usar la IA.')}</p>}
  {newFactHasContact&&<p role="status">{t('Leave email addresses and phone numbers out of your story before using AI.','No incluyas correos electrónicos ni números de teléfono en tu historia antes de usar la IA.')}</p>}
  {(facts.length>20||total>12000)&&<p role="status">{t('Shorten your saved story to use AI.','Acorta tu historia guardada para usar la IA.')}</p>}
  {busy&&<p role="status">{t('Writing your draft…','Escribiendo tu borrador…')}</p>}
  {!introOnly&&!proposal&&<div className="follow-up"><label className="resume-field">{facts.length?t('Add another detail (optional)','Agrega otro detalle (opcional)'):t('What is one thing you have done?','¿Qué es algo que has hecho?')}<textarea maxLength={2000} rows={3} value={newFact} onChange={event=>setNewFact(event.target.value)}/></label></div>}
  {!proposal&&available===true&&<WritingButton className={introOnly?'intro-polish-button':undefined} type="button" aria-describedby={introOnly?'intro-ai-disclosure':'story-ai-disclosure'} disabled={introOnly?!facts.length||hasContact||busy:(!facts.length&&!newFact.trim())||facts.length>=20&&!!newFact.trim()||facts.length>20||total+newFact.length>12000||hasContact||newFactHasContact||busy} onClick={introOnly?send:writeWithLatestStory}>{introOnly?t('Polish my introduction with AI','Mejorar la redacción de mi perfil con IA'):error?t('Retry AI writing','Reintentar con IA'):t('Write with AI','Escribir con IA')}</WritingButton>}
  {available!==false&&<p id={introOnly?'intro-ai-disclosure':'story-ai-disclosure'} className="ai-button-disclosure">{introOnly?t('This button sends your introduction to Claude (Anthropic) to rewrite it.','Este botón envía tu perfil a Claude (Anthropic) para reescribirlo.'):t('This button sends your saved story examples to Claude (Anthropic) to write your draft. Leave out private details.','Este botón envía los ejemplos guardados de tu historia a Claude (Anthropic) para crear tu borrador. Omite los datos privados.')}</p>}
  {!proposal&&available===false&&<p role="status">{t('AI writing help is unavailable right now. Your work is still here, and you can continue by hand.','La ayuda de escritura con IA no está disponible ahora. Tu trabajo sigue aquí y puedes continuar por tu cuenta.')}</p>}
  {error&&<p role="alert">{error}</p>}
  {proposal&&shownProposal&&<div className="complete-draft"><h3 ref={draftHeading} tabIndex={-1}>{t('Your résumé draft','Tu borrador de currículum')}</h3><p>{t('Does this describe you? Read it once. Change anything you need.','¿Esto te describe? Léelo una vez. Cambia lo que necesites.')}</p>
   {!!proposal.skills.length&&<section className="discovered-skills" aria-labelledby="discovered-skills-title"><h4 id="discovered-skills-title">{t("Look at the skills you've already developed",'Mira las habilidades que ya has desarrollado')}</h4><p>{t('Check each skill that fits. Confirmed skills appear in the preview and transfer into your résumé. You can edit them later.','Marca cada habilidad que te represente. Las habilidades confirmadas aparecerán en la vista previa y pasarán a tu currículum. Podrás editarlas después.')}</p><div className="skill-groups">{(['power','work'] as const).map(category=>{const items=proposal.skills.map((item,index)=>({item,index})).filter(({item})=>item.category===category);return items.length?<section key={category}><h5>{category==='power'?t('Your Power Skills','Tus habilidades personales'):t('Your Work Skills','Tus habilidades de trabajo')}</h5><ul>{items.map(({item,index})=><li key={`${category}-${index}`}><label><input type="checkbox" checked={selectedSkills.has(index)} onChange={event=>setSelectedSkills(current=>{const next=new Set(current);if(event.target.checked)next.add(index);else next.delete(index);return next;})}/><strong>{item.text}</strong></label><span>{item.explanation}</span></li>)}</ul></section>:null;})}</div></section>}
   <details><summary>{t('What this draft is based on','En qué se basa este borrador')}</summary><p>{t('Your existing résumé is kept. New wording comes from the saved examples or the introduction you sent. Pondroot has not independently verified your experience.','Se conserva tu currículum actual. Las nuevas palabras vienen de los ejemplos guardados o el perfil que enviaste. Pondroot no ha verificado tu experiencia de forma independiente.')}</p>{proposal.draft.sourceFacts.filter(f=>proposal.factIds.includes(f.id)).map(f=><p key={f.id}>{f.text}</p>)}</details>
   {!introOnly&&!!proposal.issues.length&&<section className="follow-up" aria-labelledby="follow-up-title"><h4 id="follow-up-title">{t("Let's discover a little more",'Descubramos un poco más')}</h4><p role="status">{proposal.issues.join(' ')}</p><label className="resume-field">{t('Your answer (optional)','Tu respuesta (opcional)')}<textarea maxLength={2000} value={followUp} onChange={event=>setFollowUp(event.target.value)} rows={3}/></label><button type="button" disabled={!followUp.trim()||!unchanged||draft.sourceFacts.length>=100} onClick={()=>{const answer=followUp.trim();update(current=>({...current,sourceFacts:[...current.sourceFacts,{id:crypto.randomUUID(),revision:1,text:answer,topic:'experience',origin:'user_entered'}]}));setFollowUp('');setProposal(null);}}>{t('Add answer and make a new draft','Agregar respuesta y crear otro borrador')}</button><p>{t('You can also continue with this draft without answering.','También puedes continuar con este borrador sin responder.')}</p></section>}
   {!unchanged&&<p role="alert">{t('Your story or résumé changed. Build a new draft to include your changes.','Tu historia o currículum cambió. Crea un nuevo borrador para incluir los cambios.')}</p>}
   <ResumePaper blocks={resumeBlocks(shownProposal,es,true)}/>
   <div className="discovery-actions"><AnimatedButton type="button" disabled={!unchanged||busy} onClick={()=>applyDraft(true)}>{t('Looks right — Continue','Está bien — Continuar')}</AnimatedButton><button type="button" disabled={!unchanged||busy} onClick={()=>applyDraft(false)}>{t('Edit my résumé','Editar mi currículum')}</button><button type="button" disabled={busy||!facts.length||hasContact||facts.length>20||total>12000} onClick={send}>{t('Try different wording','Probar otras palabras')}</button></div>
  </div>}
 </section>;
}
