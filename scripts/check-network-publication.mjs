// Focused mocked checks; no browser, live database, email or AI calls.
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const directory=await mkdtemp(join(tmpdir(),'pondroot-publication-'));
const state={access:'ready',subject:'synthetic-admin',calls:[],fail:false};
globalThis.__publicationCheck=state;
let checks=0;
try{
 await build({entryPoints:['app/api/admin/publication/route.ts'],outfile:join(directory,'route.mjs'),bundle:true,platform:'node',format:'esm',plugins:[{name:'mock',setup(b){
  b.onResolve({filter:/^(server-only|@clerk\/nextjs\/server)$|admin\/(access|data)$/},a=>({path:a.path,namespace:'mock'}));
  b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:a.path==='server-only'?'':a.path.includes('@clerk')?'export async function auth(){return {userId:globalThis.__publicationCheck.subject}}':a.path.endsWith('/access')?'export async function adminAccess(){return globalThis.__publicationCheck.access}':'export async function networkQuery(sql,values){const s=globalThis.__publicationCheck;s.calls.push({sql,values});if(s.fail)throw new Error("private diagnostic");return [];}'}));
 }}]});
 const {POST}=await import(pathToFileURL(join(directory,'route.mjs')));
 const payload={opportunityId:'00000000-0000-4000-8000-000000000001',decision:'published',applicationUrl:'https://example.invalid/apply',confirmed:true,reason:'Synthetic review complete'};
 const req=(body=payload,origin='https://pondroot.test')=>new Request('https://pondroot.test/api/admin/publication',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
 const check=async(label,body,expected)=>{assert.equal((await POST(body)).status,expected);checks++;console.log('PASS '+label);};
 delete process.env.PONDROOT_NETWORK_PUBLICATION_ENABLED;await check('default-off publication',req(),503);
 process.env.PONDROOT_NETWORK_PUBLICATION_ENABLED='true';state.access='denied';await check('admin authorization',req(),403);state.access='ready';state.subject=null;await check('missing identity',req(),403);state.subject='synthetic-admin';await check('cross-origin rejection',req(payload,'https://evil.invalid'),403);
 await check('explicit review required',req({...payload,confirmed:false}),400);await check('unsafe application link rejected',req({...payload,applicationUrl:'javascript:alert(1)'}),400);await check('extra private payload rejected',req({...payload,candidate:'private'}),400);await check('oversized body rejected',req({...payload,reason:'a'.repeat(5000)}),413);assert.equal(state.calls.length,0);
 await check('authorized publication uses bound actor and parameters',req(),200);assert.deepEqual(state.calls[0].values,['synthetic-admin',payload.opportunityId,'published',payload.applicationUrl,payload.reason]);
 await check('withdrawal supported',req({...payload,decision:'withdrawn',applicationUrl:''}),200);assert.equal(state.calls.at(-1).values[3],null);
 state.fail=true;const failed=await POST(req());assert.equal(failed.status,503);assert.ok(!(await failed.text()).includes('private diagnostic'));checks++;
 console.log(`${checks} focused checks passed. Database enforcement requires separate migration verification.`);
}finally{delete globalThis.__publicationCheck;await rm(directory,{recursive:true,force:true});}
