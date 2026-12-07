import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'pondroot-alignment-'));
try{
 await build({entryPoints:['lib/opportunity-alignment.ts'],bundle:true,platform:'node',format:'esm',outfile:join(dir,'alignment.mjs')});
 const {opportunityAlignment}=await import(pathToFileURL(join(dir,'alignment.mjs')));
 const opening={duties:'Communication, teamwork and cleaning.',requirements:'Experience using tools.',location:'Chicago, IL'};
 const skills=[{name:'Communication',explanation:'Helped customers.'},{name:'Leadership'},{name:'communication'},{name:'work'}];
 const result=opportunityAlignment(skills,opening,'Chicago, IL');
 assert.deepEqual(result.supported,[skills[0]]);assert.equal(result.locationMentioned,true);
 assert.equal(opportunityAlignment([],opening).supported.length,0);
 assert.equal(opportunityAlignment([{name:'Electrical certification'}],opening).supported.length,0);
 assert.equal(opportunityAlignment([],opening,'Chicago').locationMentioned,false);
 assert.deepEqual(skills[0],{name:'Communication',explanation:'Helped customers.'});
 assert.equal(opportunityAlignment([{name:'Comunicación'}],{...opening,duties:'COMUNICACIÓN y limpieza.'}).supported.length,1);
 console.log('PASS confirmed-input-only overlap, duplicate removal, word boundaries, unsupported credential exclusion, explicit location equality, input preservation and Spanish accents.');
}finally{await rm(dir,{recursive:true,force:true});}
