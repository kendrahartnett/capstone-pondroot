'use client';
import Link from 'next/link';
import {useLanguage} from '../language';

const steps=[['/resume/experience','Your Experience','Tu experiencia'],['/resume/edit','Your Résumé','Tu currículum'],['/resume/preview','Review','Revisión'],['/resume/files','Files and Next Steps','Archivos y próximos pasos']] as const;
export function JourneySteps({current}:{current:0|1|2|3}){
 const {es}=useLanguage();
 return <nav className="journey-steps" aria-label={es?'Etapas del currículum':'Résumé stages'}>{steps.map(([href,en,spanish],index)=><Link key={href} href={href} aria-label={`${es?'Paso':'Step'} ${index+1}: ${es?spanish:en}`} title={es?spanish:en} aria-current={current===index?'step':undefined}><span className="journey-number">{String(index+1).padStart(2,'0')}</span></Link>)}</nav>;
}
