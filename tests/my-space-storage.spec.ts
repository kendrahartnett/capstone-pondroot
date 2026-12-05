import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {transpileModule,ModuleKind} from 'typescript';
import {applicationInput} from '../lib/candidate-application-schema';

const input={title:'Synthetic job',company:'Example organization',url:'https://example.test/jobs/1',applied_on:null,status:'interested',notes:'Ask about the schedule.',follow_up_on:'2026-12-08',resume_id:null,opportunity_id:null};
const compile=(file:string)=>transpileModule(readFileSync(file,'utf8'),{compilerOptions:{module:ModuleKind.CommonJS}}).outputText;
const request=(body:object,method='POST',origin='http://localhost')=>new Request('http://localhost/api/candidate/applications',{method,headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
test('application inputs reject unsafe links, extra owner fields and invalid dates',()=>{
 expect(applicationInput.safeParse(input).success).toBe(true);
 for(const url of ['javascript:alert(1)','data:text/html,x','https://user:password@example.test'])expect(applicationInput.safeParse({...input,url}).success).toBe(false);
 expect(applicationInput.safeParse({...input,user_id:'another-owner'}).success).toBe(false);
 expect(applicationInput.safeParse({...input,applied_on:'not-a-date'}).success).toBe(false);
 expect(applicationInput.safeParse({...input,notes:'x'.repeat(1501)}).success).toBe(false);
});
test('application route scopes reads and mutations, preserves revisions and rejects foreign resume links',async()=>{
 const require=createRequire(__filename);const http={exports:{} as {readBodyWithLimit:unknown}};
 new Function('require','module','exports',compile('lib/http-body.ts'))(require,http,http.exports);
 const ownResume=false;let owner:string|null='owner-one',limited=false,count=0,updated=0,deleted=0;
 const calls:{sql:string;args:unknown[]}[]=[];
 const db={release(){},async query(sql:string,args:unknown[]=[]){calls.push({sql,args});
  if(sql.includes('INSERT INTO pondroot_candidate.candidate_application_limit'))return {rowCount:limited?0:1,rows:limited?[]:[{user_id:owner}]};
  if(sql.includes('FROM pondroot_candidate.candidate_resume'))return {rowCount:ownResume?1:0,rows:ownResume?[{id:args[0]}]:[]};
  if(sql.includes('count(*)'))return {rowCount:1,rows:[{count}]};
  if(sql.startsWith('INSERT INTO pondroot_candidate.candidate_application(')){expect(args.at(-1)).toBe('owner-one');return {rowCount:1,rows:[{id:args.at(-2),title:args[0],revision:1}]};}
  if(sql.startsWith('UPDATE pondroot_candidate.candidate_application ')){expect(sql).toContain('user_id=$11 AND revision=$12');expect(args[10]).toBe('owner-one');updated++;return {rowCount:0,rows:[]};}
  if(sql.startsWith('DELETE FROM pondroot_candidate.candidate_application ')){expect(sql).toContain('user_id=$2 AND revision=$3');expect(args[1]).toBe('owner-one');deleted++;return {rowCount:0,rows:[]};}
  return {rowCount:0,rows:[]};
 }};
 const route={exports:{} as {GET:(req:Request)=>Promise<Response>;POST:(req:Request)=>Promise<Response>;DELETE:(req:Request)=>Promise<Response>}};
 const mock=(name:string)=>name.includes('candidate-session')?{candidateSession:async()=>owner?{user:{id:owner}}:null}:name.includes('candidate-db')?{candidatePool:()=>({...db,connect:async()=>db})}:name.includes('http-body')?http.exports:name.includes('candidate-application-schema')?{applicationInput}:name.includes('opportunities/data')?{getInventory:async()=>({state:'ready',items:[]})}:require(name);
 new Function('require','module','exports',compile('app/api/candidate/applications/route.ts'))(mock,route,route.exports);
 owner=null;expect((await route.exports.GET(new Request('http://localhost/api/candidate/applications'))).status).toBe(401);expect(calls).toHaveLength(0);
 owner='owner-one';expect((await route.exports.POST(request(input,'POST','https://outside.test'))).status).toBe(403);expect(calls).toHaveLength(0);
 await route.exports.GET(new Request('http://localhost/api/candidate/applications'));expect(calls.at(-1)?.args).toEqual(['owner-one']);expect(calls.at(-1)?.sql).toContain('WHERE user_id=$1');
 expect((await route.exports.POST(request({...input,resume_id:'00000000-0000-4000-8000-000000000001'}))).status).toBe(400);
 limited=true;expect((await route.exports.POST(request(input))).status).toBe(429);limited=false;
 count=100;expect((await route.exports.POST(request(input))).status).toBe(409);count=0;
 const id='00000000-0000-4000-8000-000000000002';
 expect((await route.exports.POST(request({...input,id,revision:2}))).status).toBe(409);expect(updated).toBe(1);
 expect((await route.exports.DELETE(request({id,revision:2},'DELETE'))).status).toBe(409);expect(deleted).toBe(1);
 expect((await route.exports.POST(request({...input,opportunity_id:id}))).status).toBe(409);
 expect(calls.some(call=>call.sql.startsWith('INSERT INTO pondroot_candidate.candidate_application('))).toBe(false);
 expect((await route.exports.POST(request(input))).status).toBe(201);expect(calls.at(-1)?.sql).toBe('COMMIT');
});
