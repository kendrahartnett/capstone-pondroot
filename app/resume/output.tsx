'use client';
import {LoadingOverlay} from '../loading-overlay';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {candidateAuthClient} from '../../lib/candidate-auth-client';
import {hasAi} from './ai-draft';
import {useResume} from './provider';
import {resumeBlocks,type ResumeBlock} from './export-model';
import {DownloadDialog} from './download-dialog';
import {AnimatedButton} from '../animated-cta';
import {useLanguage,useText} from '../language';

export function ResumePaper({blocks}:{blocks:ResumeBlock[]}){return <div className="resume-paper output-paper">{blocks.map((b,i)=>b.kind==='name'?<h2 key={i}>{b.text}</h2>:b.kind==='heading'?<h3 key={i}>{b.text}</h3>:<p className={b.edit==='Contact'?'paper-contact':b.kind==='bullet'?'paper-bullet':b.emphasis?'paper-entry-title':'paper-body'} key={i}>{b.kind==='bullet'?'• ':''}{b.text}</p>)}</div>;}

export function FileActions(){
 const {data:session,isPending}=candidateAuthClient.useSession();
 const {draft,generation,isCurrent,reviewed}=useResume();const {es}=useLanguage();const t=useText();
 const [pdf,setPdf]=useState<{blob:Blob;revision:number;language:'en'|'es'}|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const dialog=useRef<HTMLDialogElement>(null),trigger=useRef<HTMLButtonElement>(null),operation=useRef(0),printUrls=useRef<string[]>([]);
 useEffect(()=>()=>{operation.current++;for(const url of printUrls.current)URL.revokeObjectURL(url);},[]);
 const ready=!hasAi(draft)||reviewed===draft.contentRevision;
 const language=es?'es':'en',blocks=resumeBlocks(draft,es),currentPdf=pdf?.revision===draft.contentRevision&&pdf.language===language?pdf:null;
 async function downloadPdf(){
  if(busy||!ready)return;
  if(currentPdf){dialog.current?.showModal();return;}
  const token=++operation.current;setBusy(true);setMessage(t('Preparing your PDF…','Preparando tu PDF…'));
  try{const {makePdf}=await import('./pdf');const blob=await makePdf(blocks);
   if(token!==operation.current||!isCurrent(draft,generation))return;
   setPdf({blob,revision:draft.contentRevision,language});setMessage('');
   setTimeout(()=>{if(token===operation.current&&isCurrent(draft,generation))dialog.current?.showModal();},0);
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
  <p>{t('Check the résumé above. Print needs no email. Download asks for an email.','Revisa el currículum de arriba. Imprimir no requiere correo. Descargar pide un correo.')}</p>
  <div className="file-buttons"><AnimatedButton ref={trigger} type="button" disabled={busy||!ready} onClick={downloadPdf}>{busy?t('Preparing PDF…','Preparando PDF…'):t('Download PDF','Descargar PDF')}</AnimatedButton><button className="file-print-secondary" type="button" disabled={busy||!ready} onClick={()=>void printPdf()}>{t('Print résumé','Imprimir currículum')}</button></div>
  {!isPending&&<div className="files-online">{session?.user?<><p>{t('Save a private copy in My Space. You choose when to save online.','Guarda una copia privada en Mi espacio. Tú decides cuándo guardar en línea.')}</p><Link href="/my-space">{t('Save online in My Space','Guardar en línea en Mi espacio')} →</Link></>:<><p>{t('Create an account to save your résumé online and access it later.','Crea una cuenta para guardar tu currículum en línea y acceder después.')}</p><Link href="/account?create=1">{t('Create an account','Crear una cuenta')} →</Link></>}</div>}
  <LoadingOverlay active={busy} message={t('Preparing your résumé…','Preparando tu currículum…')}/><p role="status">{message}</p>
  <details><summary>{t('Where will my file go?','¿Dónde estará mi archivo?')}</summary><p>{t('Look in Downloads or Files on your device. Attach the PDF where the employer asks. Attaching a file does not submit your application.','Busca en Descargas o Archivos en tu dispositivo. Adjunta el PDF donde lo pida el empleador. Adjuntar un archivo no envía la solicitud.')}</p><p>{t('Open the clean PDF and use its print control. Your browser may open it in a new tab or download it.','Abre el PDF limpio y usa el control de impresión del visor. El navegador puede abrirlo en otra pestaña o descargarlo.')}</p></details>
  <DownloadDialog dialog={dialog} trigger={trigger} blob={currentPdf?.blob??null} isCurrent={()=>ready&&!!currentPdf&&isCurrent(draft,generation)} onMessage={setMessage}/>
  <details><summary>{t('What comes next?','¿Qué sigue?')}</summary><p><Link href="/learn">{t('Help with applying','Ayuda para solicitar empleo')}</Link> · <Link href="/#rooted-network">{t('Explore Rooted Network','Explorar Rooted Network')}</Link></p></details>
  <div className="print-only">{ready?<ResumePaper blocks={blocks}/>:<p>{t("Review your résumé before printing.","Revisa tu currículum antes de imprimir.")}</p>}</div>
 </section>;
}
