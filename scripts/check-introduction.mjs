import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'pondroot-introduction-'));
try{
 await build({entryPoints:['lib/introduction.ts'],bundle:true,platform:'node',format:'esm',outfile:join(dir,'model.mjs')});
 const {approveIntroduction,stopIntroduction,introductionCanProceed,enqueueIntroduction}=await import(pathToFileURL(join(dir,'model.mjs')));
 const input={id:'intro',requestId:'request',ownerId:'owner',target:{opportunityId:'job',title:'Synthetic role',organization:'Synthetic employer',recipientId:'recipient',recipientName:'Synthetic contact',recipientRole:'Manager',version:1,eligible:true},snapshot:{name:'Synthetic candidate',summary:'Prepared food.',skills:['Food preparation'],experience:'Community kitchen.'},fields:['summary'],profileRevision:1,confirmed:true};
 const record=approveIntroduction(input,1000);
 assert.deepEqual(record.snapshot,{summary:'Prepared food.'});assert.equal(record.delivery,'not_sent');
 input.snapshot.summary='Changed';input.target.recipientName='Changed';assert.equal(record.snapshot.summary,'Prepared food.');assert.equal(record.target.recipientName,'Synthetic contact');
 const target=record.target;
 assert.equal(introductionCanProceed(record,'owner',target,1,'interested',1001),true);
 for(const state of ['paused','withdrawn','off'])assert.equal(introductionCanProceed(record,'owner',target,1,state,1001),false);
 assert.equal(introductionCanProceed(record,'other',target,1,'interested',1001),false);
 assert.equal(introductionCanProceed(record,'owner',target,2,'interested',1001),false);
 assert.equal(introductionCanProceed(record,'owner',{...target,recipientId:'other'},1,'interested',1001),false);
 assert.equal(introductionCanProceed(record,'owner',{...target,eligible:false},1,'interested',1001),false);
 assert.equal(introductionCanProceed(record,'owner',target,1,'interested',record.expiresAt),false);
 for(const action of ['cancelled','revoked']){const stopped=stopIntroduction(record,'owner',action);assert.equal(introductionCanProceed(stopped,'owner',target,1,'interested',1001),false);assert.equal(stopIntroduction(stopped,'owner','cancelled').state,action);}
 assert.throws(()=>stopIntroduction(record,'other','revoked'));
 assert.throws(()=>approveIntroduction({...input,confirmed:false},1000));
 assert.throws(()=>approveIntroduction({...input,fields:[]},1000));
 assert.throws(()=>approveIntroduction({...input,target:{...target,eligible:false}},1000));
 assert.equal(enqueueIntroduction([record],record).length,1);
 assert.throws(()=>enqueueIntroduction([record],{...record,snapshot:{summary:'Changed'}}));
 assert.equal(enqueueIntroduction([stopIntroduction(record,'owner','cancelled')],record)[0].state,'cancelled');
 console.log('PASS selected fields, immutable copy, no delivery, exact recipient/profile, privacy pause, expiry, ownership, cancellation/revocation, confirmation and idempotent non-delivering queue checks.');
}finally{await rm(dir,{recursive:true,force:true});}
