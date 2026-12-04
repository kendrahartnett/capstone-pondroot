import {test,expect} from '@playwright/test';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';

type Handler={POST:(request:Request)=>Promise<Response>};

async function contactHandler(){
 const windows=new Map<string,number>();let submissions=0;let notifications=0;
 const bundle=await build({entryPoints:[resolve(process.cwd(),'app/api/contact-inquiries/route.ts')],bundle:true,write:false,platform:'node',format:'cjs',plugins:[{name:'no-services',setup(b){
  b.onResolve({filter:/^(server-only|@neondatabase\/serverless|.*rn5-release|.*contact-notification)$/},args=>({path:args.path,namespace:'mock'}));
  b.onLoad({filter:/.*/,namespace:'mock'},args=>({contents:args.path==='server-only'?'':args.path==='@neondatabase/serverless'?'export const neon=()=>async(strings,...values)=>globalThis.__query(strings,values);':args.path.includes('rn5-release')?'export const inquiryIntakeConfigured=()=>true;export const contactNotificationConfigured=()=>true;':'export const processNextContactNotification=async()=>globalThis.__notify();'}));
 }}]});
 const compiled={exports:{} as Handler};
 const globals=globalThis as typeof globalThis&{__query?:unknown;__notify?:unknown};
 globals.__query=(strings:TemplateStringsArray,values:unknown[])=>{const sql=strings.join('?');if(sql.includes('throttle_inquiry')){const hash=String(values[0]);const count=windows.get(hash)??0;if(count>=5)return [{allowed:false}];windows.set(hash,count+1);return [{allowed:true}];}submissions++;return [{reference:'synthetic-reference'}];};
 globals.__notify=async()=>{notifications++;return {delivered:true};};
 new Function('require','module','exports','process','fetch',bundle.outputFiles[0].text)(createRequire(__filename),compiled,compiled.exports,{env:{NODE_ENV:'test',AI_CLIENT_HASH_SECRET:'synthetic-secret',NETWORK_INTAKE_DATABASE_URL:'synthetic-db'}},async()=>{submissions++;notifications++;return new Response('{}',{status:200});});
 return {handler:compiled.exports,counts:()=>({submissions,notifications})};
}

test('contact honeypot is silent; sixth same-client request is limited; another client continues; Turnstile is optional',async()=>{
 const {handler,counts}=await contactHandler();
 const send=(ip:string,website_confirm='')=>handler.POST(new Request('http://localhost/api/contact-inquiries',{method:'POST',headers:{origin:'http://localhost','content-type':'application/json','x-forwarded-for':ip},body:JSON.stringify({name:'Synthetic Person',email:'',responseRequested:false,category:'general',message:'A synthetic inquiry for testing.',website_confirm})}));
 let response=await send('192.0.2.1','bot-value');expect(response.status).toBe(202);expect(counts()).toEqual({submissions:0,notifications:0});
 response=await send('192.0.2.1','x'.repeat(300));expect(response.status).toBe(202);expect(counts()).toEqual({submissions:0,notifications:0});
 for(let i=0;i<5;i++){response=await send('192.0.2.1');expect(response.status).toBe(202);}
 response=await send('192.0.2.1');expect(response.status).toBe(429);expect(counts().submissions).toBe(5);
 response=await send('192.0.2.2');expect(response.status).toBe(202);expect(counts().submissions).toBe(6);
});
