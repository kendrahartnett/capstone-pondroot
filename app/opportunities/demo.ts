import type {PublicOpportunity} from './data';

export const DEMO_OPPORTUNITY_ID='00000000-0000-4000-8000-000000000006';

// Fictional UI fixture only. It is never inserted into Neon or sent to an employer.
export function demoOpportunity(now=new Date(),daysUntilExpiry=30):PublicOpportunity{
 const expires=new Date(now.getTime()+daysUntilExpiry*24*60*60*1000);
 return {
  id:DEMO_OPPORTUNITY_ID,
  demo:true,
  title:'Room Attendant — Demo Only',
  organization:'Fictional Hotel Team',
  location:'Example City, USA (fictional)',
  compensation:'$18 per hour (example only)',
  duties:'Clean guest rooms and change linens.',
  requirements:'This fictional example asks for room cleaning and working with a team.',
  background_policy:'No real background check. This is a fictional demonstration.',
  application_process:'There is no application for this demo listing. You can practice preparing your résumé.',
  application_url:null,
  reviewed_at:now.toISOString(),
  expires_at:expires.toISOString(),
  demo_es:{
   title:'Limpieza de habitaciones — Solo demostración',organization:'Equipo de hotel ficticio',location:'Ciudad de ejemplo, EE. UU. (ficticia)',
   compensation:'$18 por hora (solo ejemplo)',duties:'Limpiar habitaciones y cambiar sábanas.',
   requirements:'Este ejemplo ficticio pide experiencia limpiando habitaciones y trabajando en equipo.',
   background_policy:'No hay verificación real de antecedentes. Esta es una demostración ficticia.',
   application_process:'No puedes solicitar este puesto de demostración. Puedes practicar cómo preparar tu currículum.'
  }
 };
}
