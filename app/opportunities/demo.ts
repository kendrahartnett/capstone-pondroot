import type {PublicOpportunity} from './data';



export const DEMO_OPPORTUNITY_ID='00000000-0000-4000-8000-000000000006';



// Fictional UI fixture only. It is never inserted into Neon or sent to an employer.

export function demoOpportunity(now=new Date(),daysUntilExpiry=30):PublicOpportunity{

 const expires=new Date(now.getTime()+daysUntilExpiry*24*60*60*1000);

 return {

  id:DEMO_OPPORTUNITY_ID,

  demo:true,

  demoDetails:{schedule:'Part-time · 20–25 hours · weekday mornings',scheduleEs:'Tiempo parcial · 20–25 horas · mañanas entre semana',skills:['Communication','Teamwork','Food preparation'],skillsEs:['Comunicación','Trabajo en equipo','Preparación de alimentos'],training:'Example: food-safety training provided after hiring.',trainingEs:'Ejemplo: capacitación en seguridad alimentaria después de la contratación.'},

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



export function secondDemoOpportunity(now=new Date(),daysUntilExpiry=30):PublicOpportunity {
 const base=demoOpportunity(now,daysUntilExpiry);
 return {...base,id:'00000000-0000-4000-8000-000000000007',title:'Operations Manager',organization:'Meadowbridge Market — fictional demo employer',compensation:'$58,000–$68,000 per year (example only)',duties:'Plan team schedules, coach staff, track stock and solve day-to-day store problems.',requirements:'Experience leading a team and planning shifts. Comfortable keeping stock records. A degree is not required in this example.',demoDetails:{schedule:'Full-time · daytime · some weekends',scheduleEs:'Tiempo completo · de día · algunos fines de semana',skills:['Leadership','Problem-solving','Inventory planning'],skillsEs:['Liderazgo','Resolución de problemas','Planificación de inventario'],training:'Example: training on store systems provided. Team leadership experience is required.',trainingEs:'Ejemplo: capacitación en los sistemas de la tienda. Se requiere experiencia dirigiendo equipos.'},demo_es:{...base.demo_es!,title:'Gerente de operaciones',organization:'Meadowbridge Market — empleador ficticio',compensation:'$58,000–$68,000 al año (solo ejemplo)',duties:'Planear horarios, orientar al equipo, llevar el control de inventario y resolver problemas diarios de la tienda.',requirements:'Experiencia dirigiendo equipos y organizando turnos. Saber llevar registros de inventario. Este ejemplo no requiere un título universitario.'}};
}

export function thirdDemoOpportunity(now=new Date()):PublicOpportunity {
 const base=demoOpportunity(now);
 return {...base,id:'00000000-0000-4000-8000-000000000008',title:'Industrial Maintenance Technician',organization:'Maple Lane Manufacturing — fictional demo employer',compensation:'$28–$34 per hour (example only)',duties:'Find equipment problems, perform scheduled maintenance, replace worn parts and record repairs. Follow lockout and safety procedures.',requirements:'Hands-on experience repairing industrial equipment and reading technical diagrams. Electrical work requires the relevant training and authorization. The example employer reviews these skills before hiring.',demoDetails:{schedule:'Full-time · weekday second shift',scheduleEs:'Tiempo completo · segundo turno entre semana',skills:['Troubleshooting','Equipment repair','Safety procedures'],skillsEs:['Diagnóstico de fallas','Reparación de equipos','Procedimientos de seguridad'],training:'Example: site-specific safety training provided. Prior equipment repair experience is required.',trainingEs:'Ejemplo: capacitación de seguridad del sitio. Se requiere experiencia previa reparando equipos.'},demo_es:{...base.demo_es!,title:'Técnico de mantenimiento industrial',organization:'Maple Lane Manufacturing — empleador ficticio',compensation:'$28–$34 por hora (solo ejemplo)',duties:'Encontrar fallas, hacer mantenimiento, cambiar piezas y registrar reparaciones. Seguir los procedimientos de bloqueo y seguridad.',requirements:'Experiencia reparando equipos industriales y leyendo diagramas técnicos. Los trabajos eléctricos requieren capacitación y autorización. El empleador de ejemplo revisa estas habilidades antes de contratar.'}};
}
