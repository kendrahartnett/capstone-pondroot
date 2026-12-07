'use client';
import {useState} from 'react';
import Link from 'next/link';
import {useLanguage} from '../language';

export function PartnershipProcess({demo=false}:{demo?:boolean}) {
 const {es}=useLanguage();const t=(en:string,sp:string)=>es?sp:en;
 const [step,setStep]=useState(0);
 const steps=[
  [t('Check the employer','Conocer al empleador'),t('An employer asks to join. Pondroot checks the business and the person hiring before approving a partnership.','Un empleador pide unirse. Pondroot revisa el negocio y la persona que contrata antes de aprobar la colaboración.'),t('Example: Willowstone Café sends an inquiry. A Pondroot reviewer checks its identity and hiring contact. An inquiry alone is not approval.','Ejemplo: Willowstone Café envía una consulta. Pondroot revisa su identidad y contacto. Enviar una consulta no significa aprobación.')],
  [t('Review the opening','Revisar el puesto'),t('We check the duties, pay, location, requirements and how to apply. Old or withdrawn openings stop appearing.','Revisamos las tareas, el pago, la ubicación, los requisitos y cómo solicitar. Los puestos vencidos o retirados dejan de aparecer.'),t('Example: the café confirms a part-time role and its hours. A reviewer checks the details before choosing to publish it.','Ejemplo: el café confirma un puesto de tiempo parcial y su horario. Una persona revisa los detalles antes de publicarlo.')],
  [t('You choose the next step','Tú eliges el siguiente paso'),t('Read the details without an account. Your résumé is not sent just because you view an opening.','Lee los detalles sin una cuenta. Tu currículum no se envía por ver un puesto.'),t('Future introductions: you would review the employer and exactly what to share, then give permission. You stay in control.','Presentaciones futuras: revisarías al empleador y los datos que quieres compartir antes de dar permiso. Tú mantienes el control.')]
 ];
 return <section className="network-process" aria-labelledby="network-process-title">
  <div className="network-section-heading"><div><p className="eyebrow">{t('A careful connection','Una conexión con cuidado')}</p><h2 id="network-process-title">{t('How Rooted Network works','Cómo funciona Rooted Network')}</h2></div><Link href="/partner-with-pondroot">{t('Partner with Pondroot','Colabora con Pondroot')} →</Link></div>
  <ol className="network-steps">{steps.map(([title,body],index)=><li key={index}><span className="network-step-number">0{index+1}</span><h3>{title}</h3><p>{body}</p></li>)}</ol>
  {demo&&<details className="network-demo-walkthrough"><summary>{t('See the partnership steps','Ver los pasos de colaboración')}</summary><p className="demo-label">{t('Sample partnership','Colaboración de ejemplo')}</p><div className="network-demo-tabs" aria-label={t('Example steps','Pasos de ejemplo')}>{steps.map(([title],index)=><button key={index} type="button" aria-pressed={step===index} onClick={()=>setStep(index)}>{index+1}. {title}</button>)}</div><div role="status"><h3>{steps[step][0]}</h3><p>{steps[step][2]}</p></div></details>}
  {demo&&process.env.NODE_ENV==='development'&&<p><Link href="/my-space/introductions/preview">{t('Review a private introduction','Revisar una presentación privada')} →</Link></p>}
 </section>;
}
