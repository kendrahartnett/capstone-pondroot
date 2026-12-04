import type {PublicOpportunity} from './data';

export const DEMO_OPPORTUNITY_ID='00000000-0000-4000-8000-000000000006';

// Fictional UI fixture only. It is never inserted into Neon or sent to an employer.
export function demoOpportunity(now=new Date(),daysUntilExpiry=30):PublicOpportunity{
 const expires=new Date(now.getTime()+daysUntilExpiry*24*60*60*1000);
 return {
  id:DEMO_OPPORTUNITY_ID,
  demo:true,
  title:'Food Service Team Member',
  organization:'Willowstone Café — fictional demo employer',
  location:'Chicago, IL',
  compensation:'$17–$19 per hour (example only)',
  duties:'Help prepare food, keep the workspace clean, assist customers, organize supplies, and work with team members.',
  requirements:'Entry-level. Communication, teamwork, willingness to learn, and ability to follow food-safety instructions.',
  background_policy:'No real background check. This is a fictional demonstration.',
  application_process:'There is no application for this demo listing. You can practice preparing your résumé.',
  application_url:null,
  reviewed_at:now.toISOString(),
  expires_at:expires.toISOString(),
  demo_es:{
   title:'Miembro del equipo de servicio de alimentos',organization:'Willowstone Café — empleador ficticio',location:'Chicago, IL',
   compensation:'$17–$19 por hora (solo ejemplo)',duties:'Ayudar a preparar alimentos, limpiar el espacio, atender clientes, organizar suministros y trabajar en equipo.',
   requirements:'Nivel inicial. Comunicación, trabajo en equipo, ganas de aprender y seguir instrucciones de seguridad alimentaria.',
   background_policy:'No hay verificación real de antecedentes. Esta es una demostración ficticia.',
   application_process:'No puedes solicitar este puesto de demostración. Puedes practicar cómo preparar tu currículum.'
  }
 };
}

export function secondDemoOpportunity(now=new Date(),daysUntilExpiry=30):PublicOpportunity{
 const base=demoOpportunity(now,daysUntilExpiry);
 return {...base,id:'00000000-0000-4000-8000-000000000007',title:'Stockroom Team Member',organization:'Meadowbridge Market — fictional demo employer',compensation:'$18–$20 per hour (example only)',duties:'Organize supplies, count items, keep shelves tidy, and help the stockroom team prepare orders.',requirements:'Entry-level. Organization, communication, teamwork, and willingness to learn safe handling practices.',demo_es:{...base.demo_es!,title:'Miembro del equipo de almacén',organization:'Meadowbridge Market — empleador ficticio',compensation:'$18–$20 por hora (solo ejemplo)',duties:'Organizar suministros, contar artículos, mantener estantes ordenados y ayudar al equipo a preparar pedidos.',requirements:'Nivel inicial. Organización, comunicación, trabajo en equipo y ganas de aprender prácticas de manejo seguro.'}};
}
