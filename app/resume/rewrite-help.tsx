'use client';
import {LoadingOverlay} from '../loading-overlay';
import {useEffect,useRef,useState} from 'react';
import {useResume} from './provider';
import {useText,useLanguage} from '../language';
import type {ReviewedText} from './model';
import {aiDraftSchema,validateDraftSources,currentSources} from './ai-draft';

export function RewriteHelp({item}:{item:ReviewedText}){
 const {draft,generation,isCurrent,update}=useResume();const t=useText();const {es}=useLanguage();
 const [open,setOpen]=useState(true),[choice,setChoice]=useState('professional'),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [candidate,setCandidate]=useState<{text:string;source:typeof draft;generation:number}|null>(null);const serial=useRef(0);
 useEffect(()=>()=>{serial.current++;},[]);
 const facts=item.sourceRefs.length?draft.sourceFacts.filter(f=>item.sourceRefs.some(r=>r.factId===f.id&&r.factRevision===f.revision)):[{id:'selected_text',revision:1,text:item.text}];
 async function send(){
  if(busy||!facts.length||privateText||!currentSources(item,draft)||(!item.sourceRefs.length&&draft.sourceFacts.length>=100))return;const token=++serial.current;const source=draft,gen=generation;setBusy(true);setMessage('');setCandidate(null);
  try{
   const readiness=await fetch('/api/discover-skills',{cache:'no-store',signal:AbortSignal.timeout(15000)});if(!(await readiness.json()).available)throw Error('unavailable');
   if(token!==serial.current||!isCurrent(source,gen))return;
   const response=await fetch('/api/discover-skills',{method:'POST',signal:AbortSignal.timeout(65000),headers:{'Content-Type':'application/json'},body:JSON.stringify({schemaVersion:2,task:'rewrite',requestId:crypto.randomUUID(),language:es?'es':'en',selectedFacts:facts.map(f=>({factId:f.id,factRevision:f.revision,text:f.text})),sourceContentRevision:draft.contentRevision,rewrite:{text:item.text,style:choice}})});
   if(!response.ok)throw Error('unavailable');const result=aiDraftSchema.parse(await response.json());if(!result.summary||!validateDraftSources(result,facts.map(f=>({factId:f.id}))))throw Error('invalid');
   if(token===serial.current&&isCurrent(source,gen))setCandidate({text:result.summary.text,source,generation:gen});
  }catch{if(token===serial.current)setMessage(t('Writing help is unavailable. Your words are unchanged.','La ayuda para escribir no está disponible. Tus palabras no cambiaron.'));}finally{if(token===serial.current)setBusy(false);}
 }
 const privateText=/[^\s@]+@[^\s@]+\.[^\s@]+|\+?\d[\d\s().-]{7,}\d/.test([item.text,...facts.map(f=>f.text)].join(' '));
 return <div className="rewrite-help"><LoadingOverlay onCancel={()=>{serial.current++;setBusy(false);}} active={busy} message={t('Refining your words…','Mejorando tus palabras…')}/>{!open&&!!item.text.trim()&&<button type="button" className="text-button" onClick={()=>{setOpen(!open);serial.current++;setBusy(false);setCandidate(null);}}>{t('Help with these words','Ayuda con estas palabras')}</button>}
  {open&&<div className="tool-panel"><button className="section-ai-send" type="button" title={t('Run AI','Ejecutar IA')} disabled={!item.text.trim()||busy||privateText||!facts.length||!currentSources(item,draft)||(!item.sourceRefs.length&&draft.sourceFacts.length>=100)} onClick={send}>{busy?t('Writing…','Escribiendo…'):t('Run AI','Ejecutar IA')} <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m21 3-6 18-4-8-8-4 18-6ZM11 13 21 3"/></svg></button><label className="resume-field"><span>{t('How can we help?','¿Cómo podemos ayudar?')}</span><select value={choice} disabled={busy} onChange={e=>{setChoice(e.target.value);setCandidate(null);}}><option value="professional">{t('Make this sound more professional','Expresarlo de forma más profesional')}</option><option value="shorter">{t('Make this shorter','Hacerlo más breve')}</option><option value="description">{t('Improve this description','Mejorar esta descripción')}</option><option value="clearer">{t('Rewrite in clearer language','Usar palabras más claras')}</option></select></label>
   <details className="rewrite-sources"><summary>{t('Review words sent to AI','Revisar palabras que se envían a la IA')}</summary>   <p>{t('Only these words and supporting examples go to Claude (Anthropic) when you select Run AI.','Solo estas palabras y los ejemplos de apoyo se envían a Claude (Anthropic) cuando seleccionas Ejecutar IA.')}</p><blockquote>{item.text}</blockquote>{facts.filter(f=>f.text!==item.text).map(f=><p key={f.id}>{f.text}</p>)}
</details>
   {privateText&&<p role="alert">{t('Remove contact details before using AI.','Quita los datos de contacto antes de usar la IA.')}</p>}

   {candidate&&<><h4>{t('AI suggestion — review before using','Sugerencia de IA — revísala antes de usarla')}</h4><p>{candidate.text}</p><button type="button" disabled={candidate.source!==draft||candidate.generation!==generation} onClick={()=>{if(!isCurrent(candidate.source,candidate.generation))return;const factId=crypto.randomUUID();const next:ReviewedText={...item,text:candidate.text,included:true,origin:'ai_edited',sourceRefs:item.sourceRefs.length?item.sourceRefs:[{factId,factRevision:1}],review:{state:'needs_review',reviewedContentRevision:null}};update(d=>{const swap=(w:ReviewedText)=>w.id===item.id?next:w;return {...d,sourceFacts:item.sourceRefs.length?d.sourceFacts:[...d.sourceFacts,{id:factId,revision:1,text:item.text,topic:'other',origin:'user_entered'}],introduction:d.introduction?swap(d.introduction):undefined,skills:d.skills.map(swap),experiences:d.experiences.map(e=>({...e,bullets:e.bullets.map(swap)})),education:d.education.map(e=>({...e,credential:e.credential?swap(e.credential):undefined,details:e.details.map(swap)})),training:d.training.map(e=>({...e,name:e.name?swap(e.name):undefined,details:e.details.map(swap)})),additionalSections:d.additionalSections.map(e=>({...e,entries:e.entries.map(swap)}))};});setCandidate(null);setOpen(false);setMessage(t('Added to your résumé. The preview is updated.','Se agregó a tu currículum. La vista previa está actualizada.'));}}>{t('Add to résumé','Agregar al currículum')}</button></>}
   <button type="button" onClick={()=>{serial.current++;setOpen(false);setBusy(false);setCandidate(null);}}>{t('Keep my words','Conservar mis palabras')}</button>
  </div>}
  <p role="status">{message}</p>
 </div>;
}
