'use client';
import Link from 'next/link';
import {LoadingOverlay} from '../loading-overlay';
import {useEffect,useRef,useState} from 'react';
import {SaveToSpace} from './save-to-space';
import {hasAi} from './ai-draft';
import {useResume} from './provider';
import {resumeBlocks,type ResumeBlock} from './export-model';
import {download} from './files';
import {FollowUp} from './download-dialog';
import {AnimatedButton} from '../animated-cta';
import {useLanguage,useText} from '../language';

export function ResumePaper({blocks}:{blocks:ResumeBlock[]}){return <div className="resume-paper output-paper">{blocks.map((b,i)=>b.kind==='name'?<h2 key={i}>{b.text}</h2>:b.kind==='heading'?<h3 key={i}>{b.text}</h3>:<p className={b.edit==='Contact'?'paper-contact':b.kind==='bullet'?'paper-bullet':b.emphasis?'paper-entry-title':'paper-body'} key={i}>{b.kind==='bullet'?'• ':''}{b.text}</p>)}</div>;}

export function FileActions(){
 const {draft,generation,isCurrent,reviewed}=useResume();const {es}=useLanguage();const t=useText();
 const [pdf,setPdf]=useState<{blob:Blob;revision:number;language:'en'|'es'}|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const operation=useRef(0),printUrls=useRef<string[]>([]);
 useEffect(()=>()=>{operation.current++;for(const url of printUrls.current)URL.revokeObjectURL(url);},[]);
 const hasContent=resumeBlocks(draft,es).some(block=>block.kind!=='heading'&&block.edit!=='Contact');
 const ready=hasContent&&(!hasAi(draft)||reviewed===draft.contentRevision);
 const language=es?'es':'en',blocks=resumeBlocks(draft,es),currentPdf=pdf?.revision===draft.contentRevision&&pdf.language===language?pdf:null;
 async function downloadPdf(){
  if(busy||!ready)return;

  const token=++operation.current;setBusy(true);setMessage(t('Preparing your PDF…','Preparando tu PDF…'));
  try{const {makePdf}=await import('./pdf');const blob=currentPdf?.blob??await makePdf(blocks);
   if(token!==operation.current||!isCurrent(draft,generation))return;
   setPdf({blob,revision:draft.contentRevision,language});
   download(blob,'pondroot-resume.pdf');
   setMessage(t('Download started. Look in Downloads or Files.','Descarga iniciada. Busca en Descargas o Archivos.'));
  }catch(error){if(token===operation.current&&isCurrent(draft,generation))setMessage(es?'No se pudo preparar el PDF. Tu trabajo sigue aquí.':error instanceof Error?error.message:'PDF could not be prepared. Your work is still here.');}
  finally{if(token===operation.current)setBusy(false);}
 }
 async function printPdf(){
  if(busy||!ready)return;
  // Open during the click so asynchronous PDF preparation is not blocked as a popup.
  const viewer=window.open('about:blank','_blank');
  if(!viewer){setMessage(t('Allow a new tab to open, then select Print résumé again.','Permite abrir una nueva pestaña y selecciona Imprimir currículum otra vez.'));return;}
  viewer.opener=null;
  const token=++operation.current;setBusy(true);setMessage('');
  try{
   const {makePdf}=await import('./pdf');const blob=currentPdf?.blob??await makePdf(blocks);
   if(token!==operation.current||!isCurrent(draft,generation)){viewer.close();return;}
   if(viewer.closed)return;
   const url=URL.createObjectURL(blob);printUrls.current.push(url);
   setPdf({blob,revision:draft.contentRevision,language});
   viewer.location.replace(url);
  }catch{viewer.close();if(token===operation.current)setMessage(t('Could not prepare the PDF. Your work is still here.','No se pudo preparar el PDF. Tu trabajo sigue aquí.'));}
  finally{if(token===operation.current)setBusy(false);}
 }
 return <section id="resume-files" className="file-actions" aria-label={t('Résumé files','Archivos del currículum')}>
  <h2>{t('Your résumé files','Archivos de tu currículum')}</h2>
  <p>{t('Download a PDF to attach to an application, or open a copy to print. Save to My Pondroot keeps an editable copy in your account.','Descarga un PDF para adjuntar a una solicitud o abre una copia para imprimir. Guardar en Mi Pondroot conserva una copia editable en tu cuenta.')}</p>
  <div className="file-buttons"><AnimatedButton type="button" disabled={busy||!ready} onClick={downloadPdf}>{busy?t('Preparing PDF…','Preparando PDF…'):t('Download PDF','Descargar PDF')}</AnimatedButton><button className="file-print-secondary" type="button" disabled={busy||!ready} onClick={()=>void printPdf()}>{t('Print résumé','Imprimir currículum')}</button></div>
  {!ready&&<p><Link href="/resume/preview">{t("Review your résumé to enable PDF and print","Revisa tu currículum para activar PDF e impresión")} →</Link></p>}
  <SaveToSpace/>
  <LoadingOverlay active={busy} message={t('Preparing your résumé…','Preparando tu currículum…')}/><p role="status">{message}</p>
  <details><summary>{t('Where will my file go?','¿Dónde estará mi archivo?')}</summary><p>{t('Look in Downloads or Files on your device. Attach the PDF where the employer asks. Attaching a file does not submit your application.','Busca en Descargas o Archivos en tu dispositivo. Adjunta el PDF donde lo pida el empleador. Adjuntar un archivo no envía la solicitud.')}</p><p>{t('Open the clean PDF and use its print control. Your browser may open it in a new tab or download it.','Abre el PDF limpio y usa el control de impresión del visor. El navegador puede abrirlo en otra pestaña o descargarlo.')}</p></details>
  <FollowUp />
  <div className="print-only">{ready?<ResumePaper blocks={blocks}/>:<p>{t("Review your résumé before printing.","Revisa tu currículum antes de imprimir.")}</p>}</div>
 </section>;
}
