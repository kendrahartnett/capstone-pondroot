'use client';
import './save-to-space.css';
import {useEffect,useId,useRef,useState} from 'react';
import Link from 'next/link';
import {candidateAuthClient} from '../../lib/candidate-auth-client';
import {useResume} from './provider';
import {hasGuestWork} from './autosave';
import {serializeDraft} from './draft-file';
import {SaveDraftButton} from './files';
import {useText} from '../language';
import {SaveStatus} from '../save-status';

export function SaveToSpace({onSaved}:{onSaved?:()=>void}={}){
 const {data:session,isPending}=candidateAuthClient.useSession();const t=useText();
 const {draft,generation,isCurrent,cloudResumeId,cloudResumeRevision,cloudSavedContentRevision,setCloudSavedContentRevision,setCloudResumeId,setCloudResumeRevision}=useResume();
 const live=useRef({generation,cloudResumeId});useEffect(()=>{live.current={generation,cloudResumeId};},[generation,cloudResumeId]);
 const hasWork=hasGuestWork({draft,pendingAnswer:'',confirmedSkills:[]});
 const modal=useRef<HTMLDialogElement>(null),serial=useRef(0);const id=useId();
 const isSaved=!!cloudResumeId&&cloudSavedContentRevision===draft.contentRevision;
 const [title,setTitle]=useState(''),[copy,setCopy]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[saved,setSaved]=useState(false);
 useEffect(()=>()=>{serial.current++;},[]);
 async function save(saveTitle=title){
  if(busy||!saveTitle.trim()||!session?.user)return;const current=draft,gen=generation,savedId=cloudResumeId,token=++serial.current;setBusy(true);setMessage('');setSaved(false);
  try{const response=await fetch('/api/candidate/work',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(20000),body:JSON.stringify({kind:'resume',title:saveTitle.trim(),draft:serializeDraft(current),...(!copy&&cloudResumeId?{id:cloudResumeId,revision:cloudResumeRevision}:{})})});
   if(!response.ok){setMessage(response.status===409?t('A saved version changed or your storage is full. Your work is safe here. Open My Pondroot to check before retrying.','Una versión guardada cambió o tu espacio está lleno. Tu trabajo sigue aquí. Revisa Mi Pondroot antes de reintentar.'):t('Could not save. Your work is still here. Check your sign-in and try again.','No se pudo guardar. Tu trabajo sigue aquí. Revisa tu sesión e inténtalo otra vez.'));return;}
   const result=await response.json();if(token!==serial.current)return;
   if(live.current.generation===gen&&live.current.cloudResumeId===savedId){setCloudResumeId(result.id);setCloudResumeRevision(result.revision);setCloudSavedContentRevision(current.contentRevision);}
   setSaved(true);setCopy(false);onSaved?.();setMessage(isCurrent(current,gen)?t('Saved to My Pondroot.','Guardado en Mi Pondroot.'):t('Your earlier version was saved. Save again to keep your latest edits.','Se guardó la versión anterior. Guarda otra vez para conservar tus últimos cambios.'));
  }catch{setMessage(t('Could not confirm the save. Your work is still here; check My Pondroot before retrying.','No se pudo confirmar el guardado. Tu trabajo sigue aquí; revisa Mi Pondroot antes de reintentar.'));}finally{if(token===serial.current)setBusy(false);}
 }
 async function open(){
  if(busy||isPending)return;
  setMessage('');setSaved(false);setCopy(false);
  if(!session?.user){modal.current?.showModal();return;}
  const openedGeneration=generation,openedId=cloudResumeId;
  let saveTitle=title.trim()||t('My résumé','Mi currículum');
  if(cloudResumeId){
   setBusy(true);
   try{
    const response=await fetch('/api/candidate/work',{cache:'no-store',signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw new Error('lookup');
    const data=await response.json();
    const item=data.resumes?.find((value:{id:string;title:string})=>value.id===cloudResumeId);
    if(!item)throw new Error('missing');
    saveTitle=item.title;
   }catch{setBusy(false);setMessage(t('Could not load your saved résumé. Your work is still here. Try again.','No se pudo cargar tu currículum guardado. Tu trabajo sigue aquí. Inténtalo otra vez.'));return;}
   setBusy(false);
  }
  if(live.current.generation!==openedGeneration||live.current.cloudResumeId!==openedId)return;
  setTitle(saveTitle);await save(saveTitle);
 }

 return <div className="save-to-space"><button type="button" className="save-space-button" disabled={busy||isPending||!hasWork} title={!hasWork?t('Add résumé information before saving','Agrega información al currículum antes de guardar'):undefined} onClick={open}>{busy?t('Saving…','Guardando…'):isSaved?t('✓ Saved — manage copy','✓ Guardado — administrar copia'):t('Save to My Pondroot','Guardar en Mi Pondroot')}</button>{hasWork&&<SaveStatus state={busy?'saving':isSaved?'saved':message&&!saved?'error':'unsaved'}/>}<p role="status" className="save-space-feedback">{message}</p><dialog ref={modal} className="save-space-dialog" aria-labelledby={id} onCancel={event=>{if(busy)event.preventDefault();}}><button type="button" className="save-space-close" aria-label={t("Close","Cerrar")} onClick={()=>modal.current?.close()}>×</button><h2 id={id}>{t('Save to My Pondroot','Guardar en Mi Pondroot')}</h2>{session?.user?<><p>{t('Save a private online copy of this résumé and its story. Nothing is shared with employers.','Guarda una copia privada en línea de este currículum y su historia. No se comparte con empleadores.')}</p><form onSubmit={event=>{event.preventDefault();void save();}}><label>{t('Résumé name','Nombre del currículum')}<input required autoFocus maxLength={80} value={title} disabled={busy} onChange={event=>{setTitle(event.target.value);setSaved(false);}} placeholder={t('For example: Hotel résumé','Por ejemplo: Currículum para hotel')}/></label>{cloudResumeId&&<label className="space-check"><input type="checkbox" checked={copy} disabled={busy} onChange={event=>setCopy(event.target.checked)}/>{t('Save as a new copy instead of updating the open résumé','Guardar una copia nueva en vez de actualizar el currículum abierto')}</label>}<button type="submit" disabled={busy||!title.trim()}>{busy?t('Saving…','Guardando…'):saved?t('✓ Saved — save again','✓ Guardado — guardar otra vez'):cloudResumeId&&!copy?t('Update saved résumé','Actualizar currículum guardado'):t('Save résumé online','Guardar currículum en línea')}</button></form></>:<><p>{t('An optional account lets you save online. Your work stays in this browser for up to 24 hours unless cleared. Sign in, return here, and choose Save — nothing uploads automatically.','Una cuenta opcional te permite guardar en línea. Tu trabajo queda en este navegador hasta 24 horas salvo que lo borres. Inicia sesión, vuelve aquí y elige Guardar; nada se sube automáticamente.')}</p><div className="save-space-links"><Link href="/account">{t('Sign In','Iniciar sesión')}</Link><Link href="/account?create=1">{t('Create Account','Crear cuenta')}</Link></div><p>{t('Keep an editable file before leaving, especially on a shared device.','Guarda un archivo editable antes de salir, especialmente en un dispositivo compartido.')}</p><SaveDraftButton/></>}<p role="status">{message}</p></dialog></div>;
}
