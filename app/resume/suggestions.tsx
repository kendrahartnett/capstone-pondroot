'use client';
import {useEffect,useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
import {useLanguage} from '../language';
import {AnimatedButton,AnimatedLink} from '../animated-cta';
import {useResume} from './provider';
import type {Draft} from './model';
import {aiDraftSchema,composeDraft,validateDraftSources} from './ai-draft';
import './files.css';
import {ResumePaper} from './output';
import {resumeBlocks} from './export-model';

export function Suggestions({introOnly=false}:{introOnly?:boolean}){
 const {draft,generation,isCurrent,adopt}=useResume();const {es}=useLanguage();const router=useRouter();const t=(en:string,sp:string)=>es?sp:en;
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [proposal,setProposal]=useState<{draft:Draft;source:Draft;generation:number;issues:string[];factIds:string[]}|null>(null);
 const pending=useRef(0),draftHeading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>()=>{pending.current++;},[]);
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
  try{
   const response=await fetch('/api/discover-skills',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({schemaVersion:2,requestId:crypto.randomUUID(),task:introOnly?'rewrite':'resume_draft',...(introOnly?{rewrite:{text:facts[0].text,style:'professional'}}:{}),language:es?'es':'en',selectedFacts:facts.map(f=>({factId:f.id,factRevision:f.revision,text:f.text})),sourceContentRevision:draft.contentRevision})});
   if(!response.ok)throw Error('unavailable');const result=aiDraftSchema.parse(await response.json());if(serial!==pending.current||!isCurrent(source,sourceGeneration))return;
   if(!validateDraftSources(result,facts.map(f=>({factId:f.id}))))throw Error('invalid');
   if(introOnly&&(!result.summary||source.sourceFacts.length>=100))throw Error('invalid');
   const evidence=introOnly?facts.map(f=>({...f,id:crypto.randomUUID()})):facts;
   const candidate=introOnly
    ? composeDraft({...source,introduction:undefined,sourceFacts:[...source.sourceFacts,...evidence]}, {summary:{text:result.summary!.text,sourceFactIds:[evidence[0].id]},skills:[],experiences:[],education:[],training:[],unresolvedIssues:[]})
    : composeDraft(source,result);
   setProposal({draft:candidate,source,generation:sourceGeneration,issues:result.unresolvedIssues,factIds:evidence.map(f=>f.id)});
  }catch{if(serial===pending.current)setError(t('We could not make a complete draft. Your work is still here. Try again or write it yourself.','No pudimos crear un borrador completo. Tu trabajo sigue aquí. Inténtalo de nuevo o escribe por tu cuenta.'));}
  finally{if(serial===pending.current)setBusy(false);}
 }
 function applyDraft(approved:boolean){if(!proposal||!unchanged||busy)return;adopt(proposal.draft,approved);router.push(approved?'/resume/preview':'/resume/edit');}
 return <section className="discovery-examples" aria-label={t('AI résumé writing','Redacción del currículum con IA')}>{!proposal&&<><h2 id="writing-help-title">{proposal?t('Your résumé draft','Tu borrador de currículum'):t('Ready for a draft?','¿Listo para un borrador?')}</h2>
  <p>{t('AI does the writing. You review your résumé and choose what fits.','La IA escribe. Tú revisas tu currículum y eliges lo que te representa.')}</p></>}
  <p id={introOnly?'intro-ai-disclosure':'story-ai-disclosure'}>{introOnly?t('This button sends your introduction to Claude (Anthropic) to rewrite it.','Este botón envía tu perfil a Claude (Anthropic) para reescribirlo.'):t('This button sends your saved story examples to Claude (Anthropic) to write your draft. Leave out private details.','Este botón envía los ejemplos guardados de tu historia a Claude (Anthropic) para crear tu borrador. Omite los datos privados.')}</p>
  {hasContact&&<p role="status">{t('Remove email addresses and phone numbers before using AI.','Quita los correos y números de teléfono antes de usar la IA.')}</p>}
  {(facts.length>20||total>12000)&&<p role="status">{t('Shorten your saved story to use AI.','Acorta tu historia guardada para usar la IA.')}</p>}
  {busy&&<p role="status">{t('Writing your draft…','Escribiendo tu borrador…')}</p>}
  {!proposal&&<AnimatedButton type="button" aria-describedby={introOnly?'intro-ai-disclosure':'story-ai-disclosure'} disabled={!facts.length||facts.length>20||total>12000||hasContact||busy} onClick={send}>{introOnly?t('Improve my introduction with AI','Mejorar mi perfil con IA'):t('Build my résumé with AI','Crear mi currículum con IA')}</AnimatedButton>}
  {error&&<p role="alert">{error}</p>}
  {proposal&&<div className="complete-draft"><h3 ref={draftHeading} tabIndex={-1}>{t('Your résumé draft','Tu borrador de currículum')}</h3><p>{t('Does this describe you? Read it once. Change anything you need.','¿Esto te describe? Léelo una vez. Cambia lo que necesites.')}</p><ResumePaper blocks={resumeBlocks(proposal.draft,es,true)}/>
   <details><summary>{t('What this draft is based on','En qué se basa este borrador')}</summary><p>{t('Your existing résumé is kept. New wording comes from the saved examples or the introduction you sent. Pondroot has not independently verified your experience.','Se conserva tu currículum actual. Las nuevas palabras vienen de los ejemplos guardados o el perfil que enviaste. Pondroot no ha verificado tu experiencia de forma independiente.')}</p>{proposal.draft.sourceFacts.filter(f=>proposal.factIds.includes(f.id)).map(f=><p key={f.id}>{f.text}</p>)}</details>
   {!!proposal.issues.length&&<p role="status">{proposal.issues.join(' ')}</p>}
   {!unchanged&&<p role="alert">{t('Your story or résumé changed. Build a new draft to include your changes.','Tu historia o currículum cambió. Crea un nuevo borrador para incluir los cambios.')}</p>}
   <div className="discovery-actions"><AnimatedButton type="button" disabled={!unchanged||busy} onClick={()=>applyDraft(true)}>{t('Looks right — Continue','Está bien — Continuar')}</AnimatedButton><button type="button" disabled={!unchanged||busy} onClick={()=>applyDraft(false)}>{t('Edit my résumé','Editar mi currículum')}</button><button type="button" disabled={busy||!facts.length||hasContact||facts.length>20||total>12000} onClick={send}>{t('Try different wording','Probar otras palabras')}</button></div>
  </div>}
  {!introOnly&&!proposal&&<div className="start-actions"><AnimatedLink href="/resume/edit">{t('Continue to my résumé','Continuar a mi currículum')}</AnimatedLink></div>}
 </section>;
}
