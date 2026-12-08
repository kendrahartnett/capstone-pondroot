'use client';
import {useEffect,useRef,useState} from 'react';

function wav(chunks:Float32Array[]){
 const length=chunks.reduce((n,c)=>n+c.length,0),buffer=new ArrayBuffer(44+length*2),v=new DataView(buffer);
 const text=(offset:number,s:string)=>{for(let i=0;i<s.length;i++)v.setUint8(offset+i,s.charCodeAt(i));};
 text(0,'RIFF');v.setUint32(4,36+length*2,true);text(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);text(36,'data');v.setUint32(40,length*2,true);
 let offset=44;for(const c of chunks)for(const sample of c){v.setInt16(offset,Math.max(-1,Math.min(1,sample))*32767,true);offset+=2;}
 return buffer;
}
type Session={abort:AbortController;stream?:MediaStream;context?:AudioContext;node?:AudioWorkletNode;timer?:ReturnType<typeof setTimeout>;chunks:Float32Array[]};
function release(s:Session){clearTimeout(s.timer);s.node?.disconnect();s.stream?.getTracks().forEach(t=>t.stop());void s.context?.close().catch(()=>{});}
export function VoiceInput({es,onTranscript,compact=false,iconOnly=false,describedBy='story-ai-disclosure',reviewNotice,hideInstructions=false}:{es:boolean;onTranscript:(text:string)=>void;compact?:boolean;iconOnly?:boolean;describedBy?:string;reviewNotice?:string;hideInstructions?:boolean}){
 const [ready,setReady]=useState(false),[checked,setChecked]=useState(false),[state,setState]=useState<'idle'|'starting'|'recording'|'sending'>('idle'),[notice,setNotice]=useState('');
 const active=useRef<Session|null>(null),receive=useRef(onTranscript);
 const t=(en:string,sp:string)=>es?sp:en;
 useEffect(()=>{receive.current=onTranscript;},[onTranscript]);
 useEffect(()=>{const abort=new AbortController();fetch('/api/transcribe',{signal:abort.signal}).then(r=>r.json()).then(d=>setReady(d.available===true&&!!navigator.mediaDevices?.getUserMedia&&!!window.AudioContext)).catch(()=>{}).finally(()=>{if(!abort.signal.aborted)setChecked(true);});return()=>{abort.abort();const s=active.current;active.current=null;if(s){s.abort.abort();release(s);}};},[]);
 function cancel(){const s=active.current;active.current=null;if(s){s.abort.abort();release(s);}setState('idle');setNotice(t('Recording canceled.','Grabación cancelada.'));}
 async function finish(s:Session){
  if(active.current!==s)return;release(s);setState('sending');
  try{
   const result=await fetch(`/api/transcribe?language=${es?'es':'en'}`,{method:'POST',headers:{'Content-Type':'audio/wav','X-Request-Id':crypto.randomUUID()},body:wav(s.chunks),signal:s.abort.signal});s.chunks=[];
   if(!result.ok){const detail=result.status===429?await result.json().catch(()=>({})):null;throw new Error(result.status===429?detail?.reason==='client_limit'?'client_limit':'global_limit':'service');}
   const data=await result.json();if(active.current!==s)return;
   if(data.transcript){receive.current(data.transcript);setNotice(reviewNotice??t('Check the words, then add them to your story.','Revisa las palabras y agrégalas a tu historia.'));}else setNotice(t('No words were heard. Try again or type.','No se escucharon palabras. Inténtalo otra vez o escribe.'));
  }catch(error){if(active.current!==s)return;setNotice(error instanceof Error&&error.message==='client_limit'?t('You have used your voice help for now. You can type or try again in about an hour.','Has usado tu ayuda de voz por ahora. Puedes escribir o intentar de nuevo en aproximadamente una hora.'):error instanceof Error&&error.message==='global_limit'?t('Voice has reached its daily limit. You can type and try again tomorrow.','La voz llegó a su límite diario. Puedes escribir e intentar de nuevo mañana.'):t('Could not turn audio into words. Try again or type.','No se pudo convertir el audio en palabras. Inténtalo otra vez o escribe.'));}
  if(active.current===s){active.current=null;setState('idle');}
 }
 async function start(){
  if(active.current)return;const s:Session={abort:new AbortController(),chunks:[]};active.current=s;setState('starting');setNotice('');
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true},video:false});
   if(active.current!==s){stream.getTracks().forEach(t=>t.stop());return;}s.stream=stream;
   s.context=new AudioContext({sampleRate:16000});await s.context.audioWorklet.addModule('/audio/recorder.js');
   if(active.current!==s)return;
   s.node=new AudioWorkletNode(s.context,'pondroot-recorder');s.node.port.onmessage=e=>{if(active.current===s)s.chunks.push(e.data);};
   s.context.createMediaStreamSource(stream).connect(s.node);s.node.connect(s.context.destination);await s.context.resume();
   if(active.current!==s)return;setState('recording');s.timer=setTimeout(()=>void finish(s),30000);
  }catch{if(active.current!==s)return;release(s);active.current=null;setState('idle');setNotice(t('Microphone could not start. Allow microphone access, then try again. You can type.','No se pudo iniciar el micrófono. Permite su uso e inténtalo otra vez. Puedes escribir.'));}
 }
 return <div className={compact?'voice-input voice-input-compact':'voice-input'}>
  {compact?<><button type="button" className="voice-record-button" aria-describedby={describedBy} title={state==='recording'?t('Stop and transcribe','Detener y transcribir'):t('Speak my answer','Dictar mi respuesta')} disabled={!ready||state==='starting'||state==='sending'} onClick={()=>state==='recording'?void finish(active.current!):void start()}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5m-4 0h8"/></svg><span className={iconOnly&&state==='idle'?'sr-only':undefined}>{state==='recording'?t('Stop and transcribe','Detener y transcribir'):state==='starting'?t('Starting…','Iniciando…'):state==='sending'?t('Transcribing…','Transcribiendo…'):t('Speak my answer','Dictar mi respuesta')}</span></button>{state!=='idle'&&<button type="button" className="voice-cancel" onClick={cancel}>{t('Cancel','Cancelar')}</button>}<p role="status" className="voice-status">{state==='recording'?t('Recording. Press “Stop and transcribe” when you finish.','Grabando. Pulsa «Detener y transcribir» cuando termines.'):state==='starting'?t('Allow your microphone…','Permite el micrófono…'):state==='sending'?t('Turning your voice into words…','Convirtiendo tu voz en palabras…'):notice||(checked&&!ready?t('Voice is unavailable here. You can type instead.','La voz no está disponible aquí. Puedes escribir.'):hideInstructions?'':t('Press Speak, talk for up to 30 seconds, then stop and review your words.','Pulsa Dictar, habla hasta 30 segundos, detén y revisa tus palabras.'))}</p></>:
  <>
  {ready?<><p className="voice-service-note">{t('Speak sends audio to Deepgram to make text. No audio is saved by Pondroot. Up to 30 seconds.','Hablar envía audio a Deepgram para crear texto. Pondroot no guarda el audio. Hasta 30 segundos.')}</p>
   <button type="button" disabled={state==='starting'||state==='sending'} onClick={()=>state==='recording'?void finish(active.current!):void start()}>{state==='recording'?t('Stop and use words','Parar y usar palabras'):t('Speak','Hablar')}</button>
   {state!=='idle'&&<button type="button" onClick={cancel}>{t('Cancel','Cancelar')}</button>}
  </>:<p>{t('Voice is unavailable right now. You can type.','La voz no está disponible ahora. Puedes escribir.')}</p>}
  <p role="status">{state==='recording'?t('Listening… Stop when you are done.','Escuchando… Para cuando termines.'):state==='starting'?t('Allow your microphone…','Permite el micrófono…'):state==='sending'?t('Turning your voice into words…','Convirtiendo tu voz en palabras…'):notice}</p>
  </>}
 </div>;
}
