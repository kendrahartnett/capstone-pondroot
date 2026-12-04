'use client';
import {useEffect,useRef} from 'react';
import './loading-overlay.css';
import {useText} from './language';

export function LoadingOverlay({active,message,supportingText,inline=false,onCancel}:{active:boolean;message:string;supportingText?:string;inline?:boolean;onCancel?:()=>void}){
 const t=useText();const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const node=dialog.current;if(!inline&&active)node?.showModal();else node?.close();return()=>node?.close();},[active,inline]);
 const content=<div className="pond-loading-content" role="status" aria-live="polite"><div className="pond-radar" aria-hidden="true"><span/></div><p>{message}</p>{supportingText&&<small>{supportingText}</small>}{onCancel&&<button type="button" className="pond-loading-cancel" onClick={onCancel}>{t('Cancel','Cancelar')}</button>}</div>;
 if(inline)return active?<div className="pond-loading-inline">{content}</div>:null;
 return <dialog ref={dialog} className="pond-loading-overlay" aria-label={message} onCancel={event=>{event.preventDefault();onCancel?.();}}>{content}</dialog>;
}
