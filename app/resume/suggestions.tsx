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

export function Suggestions(){
 const {draft,generation,isCurrent,adopt}=useResume();const {es}=useLanguage();const router=useRouter();const t=(en:string,sp:string)=>es?sp:en;
 const [selected,setSelected]=useState<string[]>([]),[open,setOpen]=useState(false),[available,setAvailable]=useState(false),[busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [proposal,setProposal]=useState<{draft:Draft;source:Draft;generation:number;issues:string[];factIds:string[]}|null>(null);
 const pending=useRef(0),draftHeading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>()=>{pending.current++;},[]);
 useEffect(()=>{if(proposal){draftHeading.current?.focus();draftHeading.current?.scrollIntoView({block:'start'});}},[proposal]);
 const facts=draft.sourceFacts.filter(f=>selected.includes(f.id));const total=facts.reduce((n,f)=>n+f.text.length,0);
 const hasContact=facts.some(f=>/[^\s@]+@[^\s@]+\.[^\s@]+|\+?\d[\d\s().-]{7,}\d/.test(f.text));
 const unchanged=proposal&&proposal.source===draft&&proposal.generation===generation;
 async function prepare(){setOpen(true);setSelected([]);setError('');const serial=++pending.current;try{const response=await fetch('/api/discover-skills',{cache:'no-store'});const result=await response.json();if(serial===pending.current)setAvailable(result.available===true);}catch{if(serial===pending.current)setAvailable(false);}}
 async function send(){
  if(!available||!facts.length||facts.length>20||total>12000||hasContact||busy)return;
  const serial=++pending.current,source=draft,sourceGeneration=generation;setBusy(true);setError('');
  try{
   const response=await fetch('/api/discover-skills',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({schemaVersion:2,requestId:crypto.randomUUID(),task:'resume_draft',language:es?'es':'en',selectedFacts:facts.map(f=>({factId:f.id,factRevision:f.revision,text:f.text})),sourceContentRevision:draft.contentRevision})});
   if(!response.ok)throw Error('unavailable');const result=aiDraftSchema.parse(await response.json());if(serial!==pending.current||!isCurrent(source,sourceGeneration))return;
   if(!validateDraftSources(result,facts.map(f=>({factId:f.id}))))throw Error('invalid');
   setProposal({draft:composeDraft(source,result),source,generation:sourceGeneration,issues:result.unresolvedIssues,factIds:facts.map(f=>f.id)});setOpen(false);
  }catch{if(serial===pending.current)setError(t('We could not make a complete draft. Your work is still here. Try again or write it yourself.','No pudimos crear un borrador completo. Tu trabajo sigue aquí. Inténtalo de nuevo o escribe por tu cuenta.'));}
  finally{if(serial===pending.current)setBusy(false);}
 }
 function applyDraft(approved:boolean){if(!proposal||!unchanged||busy)return;adopt(proposal.draft,approved);router.push(approved?'/resume/preview':'/resume/edit');}
 return <section className="discovery-examples" aria-label={t('AI résumé writing','Redacción del currículum con IA')}>{!proposal&&<><h2 id="writing-help-title">{proposal?t('Your résumé draft','Tu borrador de currículum'):t('Ready for a draft?','¿Listo para un borrador?')}</h2>
  <p>{t('AI does the writing. You review your résumé and choose what fits.','La IA escribe. Tú revisas tu currículum y eliges lo que te representa.')}</p></>}
  {!proposal&&<AnimatedButton type="button" disabled={!draft.sourceFacts.length||busy} onClick={prepare}>{t('Build my résumé with AI','Crear mi currículum con IA')}</AnimatedButton>}
  {open&&<div className="tool-panel"><h3>{t('Check your words','Revisa tus palabras')}</h3><p>{t('Checked words go to Claude (Anthropic). Leave out private details.','Las palabras marcadas van a Claude (Anthropic). Omite los datos privados.')}</p><details><summary>{t('About your data','Sobre tus datos')}</summary><p>{t('Your résumé contact fields are not sent. Anything you include in these examples will be sent.','Los campos de contacto del currículum no se envían. Todo lo que incluyas en estos ejemplos se enviará.')}</p><a href="https://platform.claude.com/docs/en/manage-claude/api-and-data-retention">{t('Read Anthropic’s data policy','Lee la política de datos de Anthropic')}</a></details>
   {draft.sourceFacts.map((fact,index)=><label key={fact.id} className="discovery-select"><input type="checkbox" disabled={busy} checked={selected.includes(fact.id)} onChange={e=>setSelected(ids=>e.target.checked?[...ids,fact.id]:ids.filter(id=>id!==fact.id))}/> {t('Example','Ejemplo')} {index+1}: {fact.text}</label>)}
   {(facts.length>20||total>12000)&&<p role="alert">{t('Choose fewer examples.','Elige menos ejemplos.')}</p>}
   {hasContact&&<p role="alert">{t('Remove email addresses and phone numbers from your story before sending it to AI.','Quita los correos y números de teléfono de tu historia antes de enviarla a la IA.')}</p>}
   {!available&&<p role="status">{t('AI writing is not available yet. You can still write your résumé yourself.','La ayuda de IA aún no está disponible. Puedes escribir tu currículum por tu cuenta.')}</p>}
   <div className="discovery-actions"><AnimatedButton type="button" disabled={!available||!facts.length||facts.length>20||total>12000||hasContact||busy} onClick={send}>{busy?t('Writing…','Escribiendo…'):t('Continue with these words','Continuar con estas palabras')}</AnimatedButton><button type="button" onClick={()=>{pending.current++;setOpen(false);setBusy(false);}}>{t('Cancel','Cancelar')}</button></div></div>}
  {error&&<p role="alert">{error}</p>}
  {proposal&&<div className="complete-draft"><h3 ref={draftHeading} tabIndex={-1}>{t('Your résumé draft','Tu borrador de currículum')}</h3><p>{t('Does this describe you? Read it once. Change anything you need.','¿Esto te describe? Léelo una vez. Cambia lo que necesites.')}</p><ResumePaper blocks={resumeBlocks(proposal.draft,es,true)}/>
   <details><summary>{t('What this draft is based on','En qué se basa este borrador')}</summary><p>{t('Your existing résumé is kept. New wording comes from the examples you selected. Pondroot has not independently verified your experience.','Se conserva tu currículum actual. Las nuevas palabras vienen de los ejemplos que seleccionaste. Pondroot no ha verificado tu experiencia de forma independiente.')}</p>{proposal.source.sourceFacts.filter(f=>proposal.factIds.includes(f.id)).map(f=><p key={f.id}>{f.text}</p>)}</details>
   {!!proposal.issues.length&&<p role="status">{proposal.issues.join(' ')}</p>}
   {!unchanged&&<p role="alert">{t('Your story or résumé changed. Build a new draft to include your changes.','Tu historia o currículum cambió. Crea un nuevo borrador para incluir los cambios.')}</p>}
   <div className="discovery-actions"><AnimatedButton type="button" disabled={!unchanged||busy||open} onClick={()=>applyDraft(true)}>{t('Looks right — Continue','Está bien — Continuar')}</AnimatedButton><button type="button" disabled={!unchanged||busy||open} onClick={()=>applyDraft(false)}>{t('Edit my résumé','Editar mi currículum')}</button><button type="button" disabled={busy||open} onClick={prepare}>{t('Try different wording','Probar otras palabras')}</button></div>
  </div>}
  {!proposal&&<div className="start-actions"><AnimatedLink href="/resume/edit">{t('Continue to my résumé','Continuar a mi currículum')}</AnimatedLink></div>}
 </section>;
}
