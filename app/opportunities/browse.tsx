'use client';
import {useState} from 'react';
import Link from 'next/link';
import {useLanguage} from '../language';
import {DemoOpportunityCard} from './demo-card';
import {CandidateOpportunityActions} from './candidate-actions';
import {normalizeOpportunityText} from '../../lib/opportunity-alignment';
import type {PublicOpportunity} from './data';

export function OpportunityBrowse({items,introductionsEnabled=false}:{items:PublicOpportunity[];introductionsEnabled?:boolean}){
 const {es}=useLanguage();const t=(en:string,sp:string)=>es?sp:en;
 const [role,setRole]=useState(''),[location,setLocation]=useState('');
 const visible=items.filter(item=>{
  const copy=es&&item.demo_es?item.demo_es:item;
  return normalizeOpportunityText(copy.title+' '+copy.duties).includes(normalizeOpportunityText(role))&&normalizeOpportunityText(copy.location).includes(normalizeOpportunityText(location));
 });
 return <section className="network-browse" aria-label={t('Explore openings','Explorar puestos')}>
  <div className="network-filters" role="search" aria-label={t('Filter openings','Filtrar puestos')}><div><label>{t('Role or task','Puesto o tarea')}<input value={role} maxLength={120} onChange={e=>setRole(e.target.value)}/></label><label>{t('City or area','Ciudad o zona')}<input value={location} maxLength={120} onChange={e=>setLocation(e.target.value)}/></label><button type="button" onClick={()=>{setRole('');setLocation('');}}>{t('Clear filters','Borrar filtros')}</button></div></div>
  <p className="network-results" role="status">{visible.length} {t('openings shown','puestos mostrados')}</p>
  {!visible.length&&<p className="network-results">{t('No openings use those words. Try a different task or clear the filters.','Ningún puesto usa esas palabras. Prueba otra tarea o borra los filtros.')}</p>}
  <div className="opportunities-list">{visible.map(item=>item.demo?<DemoOpportunityCard key={item.id} item={item}/>:<article className="opportunity-card" key={item.id}><p className="eyebrow">{item.organization}</p><h2>{item.title}</h2><p>{item.location} · {item.compensation}</p><p>{item.duties}</p><p>{t('Reviewed','Revisado')}: {new Date(item.reviewed_at).toLocaleDateString(es?'es-US':'en-US')}</p><p>{t('Expires','Vence')}: {new Date(item.expires_at).toLocaleDateString(es?'es-US':'en-US')}</p><Link href={`/opportunities/${item.id}`}>{t('View opening','Ver puesto')} →</Link><CandidateOpportunityActions item={item} introductionsEnabled={introductionsEnabled}/></article>)}</div>
 </section>;
}
