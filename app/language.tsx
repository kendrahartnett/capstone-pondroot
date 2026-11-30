'use client';
import {createContext, useContext, useState, useEffect} from 'react';
const LanguageContext = createContext<{es:boolean;setEs:(value:boolean)=>void}>({es:false, setEs:()=>{}});
export function LanguageProvider({children}:{children:React.ReactNode}) {
 const [es,setEs]=useState(false);
 useEffect(()=>{document.documentElement.lang=es?'es':'en';},[es]);
 return <LanguageContext.Provider value={{es,setEs}}>{children}</LanguageContext.Provider>;
}
export const useLanguage=()=>useContext(LanguageContext);
export const useText=()=>{const {es}=useLanguage();return (english:string,spanish:string)=>es?spanish:english;};
export function LanguageSwitch(){const {es,setEs}=useLanguage();return <div className="language-switch"><button type="button" lang={es?'es':'en'} aria-label={es?'English':'Español'} aria-describedby="language-tip" onClick={()=>setEs(!es)}><span aria-hidden="true">{es?'Español':'English'}</span><span className="language-chevron" aria-hidden="true">⇄</span></button><span className="language-tooltip" role="tooltip" id="language-tip">{es?'Switch to English':'Cambiar a Español'}</span></div>;}
