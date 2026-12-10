'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useLanguage} from './language';
export function Navigation(){
 const path=usePathname(); const {es}=useLanguage();
 const links=[['/',es?'Inicio':'Home'],['/resume/start',es?'Mi currículum':'My résumé'],['/opportunities','Rooted Network'],['/documents',es?'Lo que necesitas para empezar a trabajar':'What You Need to Get Hired'],['/learn',es?'Prepararse para trabajar':'Getting Ready for Work'],['/about',es?'Acerca de Pondroot':'About Pondroot']];
 return <nav lang={es?'es':'en'} aria-label={es?'Navegación principal':'Main navigation'}>{links.map(([href,label])=><Link key={href} href={href} aria-current={!href.includes('#')&&(href==='/'?path==='/':path.startsWith(href.split('/').slice(0,2).join('/')))?'page':undefined}>{label}</Link>)}</nav>;
}
