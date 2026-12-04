import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {transpileModule,ModuleKind} from 'typescript';

test('unconfigured authentication denies access without touching either identity database',async()=>{
 const source=transpileModule(readFileSync('lib/candidate-session.ts','utf8'),{compilerOptions:{module:ModuleKind.CommonJS}}).outputText;
 const compiled={exports:{} as {candidateSession:(headers:Headers)=>Promise<unknown>}};
 const mock=(name:string)=>name==='server-only'?{}:name.includes('neon-auth-server')?{neonAuthConfigured:()=>false}:name==='./candidate-auth'?{candidateAuthConfigured:()=>false,candidateAuth:{api:{getSession:()=>{throw new Error('Must not query disabled auth');}}}}:name.includes('candidate-db')?{candidatePool:()=>{throw new Error('Must not connect');}}:{};
 new Function('require','module','exports',source)(mock,compiled,compiled.exports);
 expect(await compiled.exports.candidateSession(new Headers())).toBeNull();
});

test('managed identity needs verification and original password before existing work is linked',async()=>{
 const compile=(path:string)=>transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ModuleKind.CommonJS}}).outputText;
 const require=createRequire(__filename);
 const http={exports:{} as {readBodyWithLimit:unknown}};
 new Function('require','module','exports',compile('lib/http-body.ts'))(require,http,http.exports);
 let verified=true,existing=true,attempts=0,owner:string|null=null,created=false;
 const db={release(){},async query(sql:string,args:unknown[]=[]):Promise<{rows:Record<string,unknown>[]} >{
  if(sql.includes('SELECT "userId"'))return {rows:[]};
  if(sql.includes('SELECT id FROM'))return {rows:existing?[{id:'original-owner'}]:[]};
  if(sql.includes('SELECT id,count'))return {rows:attempts?[{id:'rate',count:attempts,lastRequest:Date.now()}]:[]};
  if(sql.includes('SELECT password'))return {rows:[{password:'synthetic-hash'}]};
  if(sql.includes('INSERT INTO pondroot_candidate.account'))owner=String(args[3]);
  if(sql.includes('INSERT INTO pondroot_candidate."user"'))created=true;
  return {rows:[]};
 }};
 const mock=(name:string)=>name==='better-auth/crypto'?{verifyPassword:async({password}:{password:string})=>password==='original-password'}:name.includes('neon-auth-server')?{neonAuthConfigured:()=>true,neonAuth:{getSession:async()=>({data:verified?{user:{id:'managed-id',email:'synthetic@example.test',name:'Synthetic',emailVerified:true}}:null})}}:name.includes('candidate-db')?{candidatePool:()=>({connect:async()=>db})}:name.includes('http-body')?http.exports:require(name);
 const route={exports:{} as {POST:(request:Request)=>Promise<Response>}};
 new Function('require','module','exports',compile('app/api/candidate/connect/route.ts'))(mock,route,route.exports);
 const request=(body:object={},origin='http://localhost')=>new Request('http://localhost/api/candidate/connect',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
 verified=false;expect((await route.exports.POST(request())).status).toBe(401);
 verified=true;expect((await route.exports.POST(request({},'https://outside.example'))).status).toBe(403);
 expect((await route.exports.POST(request())).status).toBe(409);
 expect((await route.exports.POST(request({password:'wrong'}))).status).toBe(403);expect(owner).toBeNull();
 expect((await route.exports.POST(request({password:'original-password'}))).status).toBe(200);expect(owner).toBe('original-owner');expect(created).toBe(false);
 attempts=5;expect((await route.exports.POST(request({password:'wrong'}))).status).toBe(429);
 attempts=0;existing=false;expect((await route.exports.POST(request())).status).toBe(200);expect(created).toBe(true);expect(owner).toBe('neon:managed-id');
});
