'use client';
import {useEffect} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {LanguageSwitch,useLanguage,useText} from './language';
import {Navigation} from './navigation';
import {PublicFooter} from './footer';
import {usePathname} from 'next/navigation';
import {useRouter} from 'next/navigation';
import {useState} from 'react';
import {candidateAuthClient} from '../lib/candidate-auth-client';
import {useResume} from './resume/provider';
export function SiteChrome({children}:{children:React.ReactNode}){
 const path=usePathname();
 if(path==='/shanelle-story'||path==='/shanelle-story2') return <>{children}</>;
 return <StandardChrome>{children}</StandardChrome>;
}

function StandardChrome({children}:{children:React.ReactNode}){
 const {es}=useLanguage();const t=useText();const path=usePathname();
 const router=useRouter(),{clear}=useResume();
 const {data:session,isPending}=candidateAuthClient.useSession();
 const [signingOut,setSigningOut]=useState(false),[signOutError,setSignOutError]=useState(false);
 async function signOut(){setSigningOut(true);setSignOutError(false);try{const result=await candidateAuthClient.signOut();if(result.error)throw new Error();clear();router.replace('/');router.refresh();}catch{setSignOutError(true);}finally{setSigningOut(false);}}
 const titles:Record<string,[string,string]>={'/':['Pondroot — A stronger start. A clearer path.','Pondroot — Un comienzo más fuerte. Un camino más claro.'],'/account':['Your account | Pondroot','Tu cuenta | Pondroot'],'/account/settings':['Account & Privacy | Pondroot','Cuenta y privacidad | Pondroot'],'/account/reset-password':['Reset password | Pondroot','Restablecer contraseña | Pondroot'],'/my-space':['My Pondroot | Pondroot','Mi Pondroot | Pondroot'],'/opportunities':['Rooted Network | Pondroot','Rooted Network | Pondroot'],'/resume/start':['Start your résumé | Pondroot','Comienza tu currículum | Pondroot'],'/resume/experience':['Your experience | Pondroot','Tu experiencia | Pondroot'],'/resume/edit':['Write your résumé | Pondroot','Crea tu currículum | Pondroot'],'/resume/preview':['Review your résumé | Pondroot','Revisa tu currículum | Pondroot'],'/resume/files':['Download your résumé | Pondroot','Descarga tu currículum | Pondroot'],'/documents':['Understand your work documents | Pondroot','Entiende tus documentos para trabajar | Pondroot'],'/learn':['Applying for Jobs Online | Pondroot','Solicitar empleo en línea | Pondroot'],'/learn/interview':['Interview practice | Pondroot','Práctica de entrevista | Pondroot'],'/learn/interview/practice':['Interview coach | Pondroot','Práctica guiada | Pondroot'],'/partner-with-pondroot':['Partner With Pondroot','Colabora con Pondroot'],'/contact':['Contact Us | Pondroot','Contáctanos | Pondroot'],'/support':['Get Support | Pondroot','Pide apoyo | Pondroot'],'/admin/login':['Admin sign in | Pondroot','Admin sign in | Pondroot'],'/admin':['Private workspace | Pondroot','Private workspace | Pondroot']};const title=(titles[path]??['Page not found | Pondroot','Página no encontrada | Pondroot'])[es?1:0];
 useEffect(()=>{
  const applyTitle=()=>{if(document.title!==title)document.title=title;};
  applyTitle();
  const observer=new MutationObserver(applyTitle);
  observer.observe(document.head,{childList:true,subtree:true,characterData:true});
  return()=>observer.disconnect();
 },[title]);
 if(path.startsWith('/admin')) return <>{children}</>;
 return <><a className="skip" href="#main">{t('Skip to main content','Saltar al contenido principal')}</a><header className="header"><div className="brand-row"><Link href="/" aria-label={t('Pondroot home','Inicio de Pondroot')}><Image src="/brand/pondroot-wordmark.png" width={2172} height={724} alt="Pondroot" className="wordmark" priority /></Link><div className="header-actions"><LanguageSwitch /><div className="account-nav" aria-busy={isPending||signingOut}>{!isPending&&(session?.user?.emailVerified||session?.user&&process.env.NODE_ENV!=='production'?<><Link className="account-entry" href="/my-space">{t('My Pondroot','Mi Pondroot')}</Link><button className="account-entry" type="button" disabled={signingOut} onClick={()=>void signOut()}>{signingOut?t('Signing out…','Cerrando sesión…'):t('Sign Out','Cerrar sesión')}</button></>:<Link className="account-entry" href="/account">{t('Sign In','Iniciar sesión')}</Link>)}</div></div></div>{signOutError&&<p role="alert" className="header-error">{t('Could not sign out. Try again.','No se pudo cerrar sesión. Inténtalo de nuevo.')}</p>}<Navigation /></header><div lang={es?'es':'en'}>{children}</div><PublicFooter /></>;
}
