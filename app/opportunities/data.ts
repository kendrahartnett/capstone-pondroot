import 'server-only';
import {Pool} from 'pg';
import {demoOpportunity,secondDemoOpportunity,thirdDemoOpportunity} from './demo';
export type PublicOpportunity = {id:string;title:string;organization:string;location:string;compensation:string;duties:string;requirements:string;background_policy:string;application_process:string;application_url:string|null;reviewed_at:string;expires_at:string;demo?:boolean;demoDetails?:{schedule:string;scheduleEs:string;skills:string[];skillsEs:string[];training:string;trainingEs:string;};demo_es?:Pick<PublicOpportunity,'title'|'organization'|'location'|'compensation'|'duties'|'requirements'|'background_policy'|'application_process'>};
export type Inventory = {state:'ready'|'demo';items:PublicOpportunity[]}|{state:'unavailable';items:[]};
// Demo cards are now limited to development/preview by the latest owner instruction.
// The historical public meeting showcase is no longer enabled in production.
export function withMeetingDemo(inventory:Inventory):Inventory{
 const preview=process.env.VERCEL_ENV==='preview';
 const localDemo=process.env.NODE_ENV==='development'&&process.env.PONDROOT_PUBLIC_DEMO_ENABLED==='true';
 if((!preview&&!localDemo)||process.env.PONDROOT_PUBLIC_DEMO_ENABLED==='false'||inventory.state==='demo')return inventory;
 // Keep an operational outage visible; do not disguise it with sample jobs.
 if(inventory.state==='unavailable')return inventory;
 return {state:inventory.items.length?'ready':'demo',items:[...inventory.items,demoOpportunity(),secondDemoOpportunity(),thirdDemoOpportunity()]};
}
// A dedicated read-only role is required. Never use the private RN5 application URL here.
export async function getInventory(demoMode?:string):Promise<Inventory>{
 // Vercel Preview displays only a labeled fixture. A local developer may request it
 // with ?demo=1. Production ignores that query and never reads this fixture.
 if(process.env.VERCEL_ENV==='preview'||(process.env.NODE_ENV==='development'&&demoMode)){
  const fixture=demoOpportunity(new Date(),demoMode==='expired'?-1:30);
  return {state:'demo',items:demoMode==='withdrawn'||new Date(fixture.expires_at).getTime()<=Date.now()?[]:[fixture,secondDemoOpportunity(),thirdDemoOpportunity()]};
 }
 if(process.env.PONDROOT_OPPORTUNITIES_ENABLED!=='true') return {state:'ready',items:[]};
 const url=process.env.NETWORK_PUBLIC_DATABASE_URL;
 if(!url)return {state:'unavailable',items:[]};
 const pool=new Pool({connectionString:url,max:1,connectionTimeoutMillis:3000});
 try{const result=await pool.query<PublicOpportunity>('select * from pondroot_network.list_public_opportunities()');return {state:'ready',items:result.rows};}
 catch{return {state:'unavailable',items:[]};}
 finally{await pool.end();}
}
