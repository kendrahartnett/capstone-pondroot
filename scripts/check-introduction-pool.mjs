import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const directory=await mkdtemp(join(tmpdir(),'pondroot-intro-pool-'));
const state={active:0,released:0,rates:[],commands:[]};
const pool={query:async(sql,values)=>{assert.equal(state.active,0,'rate query must not need a second connection while holding a transaction');state.rates.push(values);return {rowCount:1,rows:[{}]};},connect:async()=>{assert.ok(state.active<3);state.active++;return {query:async(sql)=>{state.commands.push(sql);if(sql.includes('pg_advisory_xact_lock'))throw new Error('synthetic-lock-stop');if(sql.includes('SELECT user_id'))return {rows:[]};return {rows:[]};},release:()=>{state.active--;state.released++;}};}};
globalThis.__introPool=pool;
try{
 await build({entryPoints:['lib/introduction-store.ts'],bundle:true,platform:'node',format:'esm',outfile:join(directory,'service.mjs'),plugins:[{name:'bounded-pool',setup(b){b.onResolve({filter:/^server-only$|^pg$|candidate-db$/},a=>({path:a.path,namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:a.path==='server-only'?'':a.path==='pg'?'export class Pool{connect(){throw new Error("No network expected")}}':'export function candidatePool(){return globalThis.__introPool}'}));}}]});
 const {changeIntroduction,readEmployerIntroduction}=await import(pathToFileURL(join(directory,'service.mjs')));
 const results=await Promise.allSettled([1,2,3].map(index=>changeIntroduction('owner'+index,{action:'cancel',id:'00000000-0000-4000-8000-000000000001'})));
 assert.ok(results.every(result=>result.status==='rejected'&&result.reason.message==='synthetic-lock-stop'));assert.equal(state.active,0);assert.equal(state.released,3);assert.ok(state.rates.every(rate=>rate[1]===100&&rate[2]===1000));assert.ok(state.commands.includes("SET LOCAL lock_timeout='3s'"));
 await assert.rejects(readEmployerIntroduction('a'.repeat(43),'synthetic@example.invalid'),error=>error.status===404);assert.equal(state.active,0);assert.equal(state.released,4);assert.ok(state.commands.filter(sql=>sql==="SET LOCAL statement_timeout='10s'").length>=4);
 console.log('PASS three concurrent requests do not hold pool slots during rate checks; all error paths release clients; owner and recipient transactions use bounded waits. Mocked scheduling, not PostgreSQL lock-concurrency proof.');
}finally{delete globalThis.__introPool;await rm(directory,{recursive:true,force:true});}
