import 'server-only';
import {Pool} from 'pg';
export type PublicOpportunity = {id:string;title:string;organization:string;location:string;compensation:string;duties:string;requirements:string;background_policy:string;application_process:string;application_url:string|null;reviewed_at:string;expires_at:string};
export type Inventory = {state:'ready';items:PublicOpportunity[]}|{state:'unavailable';items:[]};
// A dedicated read-only role is required. Never use the private RN5 application URL here.
export async function getInventory():Promise<Inventory>{
 if(process.env.PONDROOT_OPPORTUNITIES_ENABLED!=='true') return {state:'ready',items:[]};
 const url=process.env.NETWORK_PUBLIC_DATABASE_URL;
 if(!url)return {state:'unavailable',items:[]};
 const pool=new Pool({connectionString:url,max:1,connectionTimeoutMillis:3000});
 try{const result=await pool.query<PublicOpportunity>('select * from pondroot_network.list_public_opportunities()');return {state:'ready',items:result.rows};}
 catch{return {state:'unavailable',items:[]};}
 finally{await pool.end();}
}
