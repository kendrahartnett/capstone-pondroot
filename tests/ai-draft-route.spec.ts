import {test,expect} from '@playwright/test';
import {build} from 'esbuild';
import {createRequire} from 'node:module';

// Execute the real handler with a private, synthetic process environment and fully
// replaced database/provider dependencies. No env files, database or network calls.
let code:string;
test.beforeAll(async()=>{const result=await build({entryPoints:['app/api/discover-skills/route.ts'],bundle:true,write:false,platform:'node',format:'cjs',plugins:[{name:'no-services',setup(b){b.onResolve({filter:/^(server-only|@neondatabase\/serverless)$/},args=>({path:args.path,namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},args=>({contents:args.path==='server-only'?'':'export const neon=()=>async()=>[{allowed:true}];'}));}}]});code=result.outputFiles[0].text;});

test('real handler keeps supported sections while withholding unsupported claims',async()=>{
 const w=(text:string)=>({text,sourceFactIds:['one']});
 let output={summary:w('Reliable worker with housekeeping experience.'),skills:[{...w('Room cleaning'),category:'work' as const,explanation:'You described cleaning rooms.'}],experiences:[{bullets:[w('Cleaned rooms and changed linens.')]}],education:[],training:[],unresolvedIssues:[]};
 let calls=0;const provider:typeof fetch=async(input,init)=>{calls++;const url=String(input);const body=JSON.parse(String(init?.body));expect(body.output_config.effort).toBe('medium');if(url.endsWith('count_tokens'))return Response.json({input_tokens:500});if(url.endsWith('/messages'))return Response.json({stop_reason:'end_turn',content:[{type:'text',text:JSON.stringify(output)}]});throw Error('Unexpected external request');};
 const compiledModule={exports:{} as {POST:(r:Request)=>Promise<Response>}};
 new Function('require','module','exports','process','fetch',code)(createRequire(__filename),compiledModule,compiledModule.exports,{env:{PONDROOT_AI_ENABLED:'true',ANTHROPIC_API_KEY:'synthetic-test-key',AI_DATABASE_URL:'synthetic-test-db'}},provider);
 const invoke=(extra={})=>compiledModule.exports.POST(new Request('http://localhost/api/discover-skills',{method:'POST',headers:{origin:'http://localhost','content-type':'application/json'},body:JSON.stringify({schemaVersion:2,task:'resume_draft',language:'en',requestId:crypto.randomUUID(),selectedFacts:[{factId:'one',factRevision:1,text:'I cleaned rooms and changed linens.'}],sourceContentRevision:1,...extra})}));
 let response=await invoke();expect(response.status).toBe(200);expect(await response.json()).toEqual(output);
 output={...output,summary:w('Certified cleaning expert')};response=await invoke();expect(response.status).toBe(200);expect(await response.json()).toEqual({...output,summary:null});
 output={...output,skills:[],experiences:[]};response=await invoke();expect(response.status).toBe(503);
 output={...output,summary:{text:'Room cleaning',sourceFactIds:['missing']}};response=await invoke();expect(response.status).toBe(503);
 const before=calls;response=await invoke({selectedFacts:[{factId:'one',factRevision:1,text:'Contact private@example.test'}]});expect(response.status).toBe(400);expect(calls).toBe(before);
});
