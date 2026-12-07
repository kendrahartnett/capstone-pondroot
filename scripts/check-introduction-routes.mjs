import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const temporary=await mkdtemp(join(tmpdir(),'pondroot-intro-routes-'));
const state={candidate:{user:{id:'owner'}},recipient:{user:{email:'contact@example.invalid',emailVerified:true}},calls:[]};globalThis.__introRoutes=state;
const plugin={name:'no-live-services',setup(b){b.onResolve({filter:/candidate-session$|introduction-store$|neon-auth-server$/},a=>({path:a.path,namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},a=>({resolveDir:process.cwd(),contents:a.path.endsWith('candidate-session')?'export async function candidateSession(){return globalThis.__introRoutes.candidate}':a.path.endsWith('neon-auth-server')?'export const neonAuthConfigured=()=>true;export const neonAuth={getSession:async()=>({data:globalThis.__introRoutes.recipient})};':`import {z} from 'zod';export const introductionsEnabled=()=>process.env.PONDROOT_INTRODUCTIONS_ENABLED==='true';export const introCommand=z.discriminatedUnion('action',[z.strictObject({action:z.literal('approve'),id:z.uuid(),confirmed:z.literal(true)})]);export class IntroductionError extends Error{};export async function listIntroductions(user){globalThis.__introRoutes.calls.push({user});return []};export async function changeIntroduction(user,input){globalThis.__introRoutes.calls.push({user,input});return {deliveryEnabled:false}};export async function readEmployerIntroduction(token,email){globalThis.__introRoutes.calls.push({token,email});return {snapshot:{summary:'Synthetic copy'}}}` }));}};
const request=(body,url='https://pondroot.test/api/candidate/introductions',origin='https://pondroot.test')=>new Request(url,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
try{
 for(const [name,path] of [['candidate','app/api/candidate/introductions/route.ts'],['employer','app/api/employer/introduction/route.ts']])await build({entryPoints:[path],bundle:true,platform:'node',format:'esm',outfile:join(temporary,name+'.mjs'),plugins:[plugin]});
 const c=await import(pathToFileURL(join(temporary,'candidate.mjs'))),e=await import(pathToFileURL(join(temporary,'employer.mjs')));
 delete process.env.PONDROOT_INTRODUCTIONS_ENABLED;const payload={action:'approve',id:'00000000-0000-4000-8000-000000000001',confirmed:true};
 assert.equal((await c.POST(request(payload))).status,503);assert.equal(state.calls.length,0);
 process.env.PONDROOT_INTRODUCTIONS_ENABLED='true';assert.equal((await c.POST(request(payload,undefined,'https://evil.invalid'))).status,403);
 state.candidate=null;assert.equal((await c.POST(request(payload))).status,401);state.candidate={user:{id:'owner'}};
 assert.equal((await c.POST(request({...payload,confirmed:false}))).status,400);assert.equal((await c.POST(request({...payload,userId:'other',snapshot:'tampered'}))).status,400);assert.equal((await c.POST(request({...payload,extra:'x'.repeat(5000)}))).status,413);assert.equal(state.calls.length,0);
 const approved=await c.POST(request(payload));assert.equal(approved.status,200);assert.equal(state.calls[0].user,'owner');assert.ok(approved.headers.get('cache-control').includes('no-store'));
 const url='https://pondroot.test/api/employer/introduction',token='a'.repeat(43);assert.equal((await e.POST(request({token},url))).status,404);
 process.env.PONDROOT_EMPLOYER_ACCESS_ENABLED='true';state.recipient={user:{email:'contact@example.invalid',emailVerified:false}};assert.equal((await e.POST(request({token},url))).status,401);state.recipient={user:{email:'contact@example.invalid',emailVerified:true}};
 assert.equal((await e.POST(request({token:'short'},url))).status,404);assert.equal((await e.POST(request({token,email:'other@example.invalid'},url))).status,404);
 const view=await e.POST(request({token},url));assert.equal(view.status,200);assert.equal(state.calls.at(-1).email,'contact@example.invalid');assert.equal(view.headers.get('referrer-policy'),'no-referrer');assert.ok(view.headers.get('cache-control').includes('no-store'));
 console.log('PASS route gates, exact origin, verified candidate, bounded strict input, explicit approval, server-bound owner, verified recipient binding and private response headers. No services called.');
}finally{delete globalThis.__introRoutes;await rm(temporary,{recursive:true,force:true});}
