import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const dir=await mkdtemp(join(tmpdir(),'pondroot-intro-preview-'));
process.env.NODE_ENV='development';process.env.PONDROOT_INTRODUCTION_PREVIEW_DIRECTORY=join(dir,'data');
try{
 await build({entryPoints:['lib/introduction-preview-store.ts'],bundle:true,platform:'node',format:'esm',outfile:join(dir,'store.mjs'),plugins:[{name:'server-boundary',setup(b){b.onResolve({filter:/^server-only$/},()=>({path:'empty',namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:''}));}}]});
 const store=await import(pathToFileURL(join(dir,'store.mjs')));
 assert.deepEqual(store.previewIntroductions(),[]);
 const input={action:'approve',requestId:'00000000-0000-4000-8000-000000000020',fields:['summary']};
 store.changePreview(input);const records=store.previewIntroductions();assert.equal(records.length,1);assert.deepEqual(records[0].snapshot,{summary:store.previewSnapshot.summary});
 store.changePreview(input);assert.equal(store.previewIntroductions().length,1);
 const id=records[0].id;store.changePreview({action:'check_queue',id});assert.equal(store.previewIntroductions()[0].checks,1);assert.equal(store.previewIntroductions()[0].queue,'held');
 const {token}=store.changePreview({action:'issue_access',id});assert.equal(token.length,43);
 assert.ok(store.readPreviewRecipient(token,'approved'));assert.equal(store.readPreviewRecipient(token,'different'),null);
 store.changePreview({action:'revoke',id});assert.equal(store.readPreviewRecipient(token,'approved'),null);assert.equal(store.previewIntroductions()[0].state,'revoked');
 store.changePreview(input);assert.equal(store.previewIntroductions()[0].state,'revoked');
 store.changePreview({action:'approve',requestId:'00000000-0000-4000-8000-000000000021',fields:['summary']});
 const active=store.previewIntroductions().find(row=>row.state==='approved');const access=store.changePreview({action:'issue_access',id:active.id});
 store.changePreview({action:'pause_all'});assert.equal(store.previewPaused(),true);assert.equal(store.readPreviewRecipient(access.token,'approved'),null);assert.throws(()=>store.changePreview({action:'approve',requestId:'00000000-0000-4000-8000-000000000022',fields:['summary']}));
 store.changePreview({action:'resume'});assert.equal(store.previewPaused(),false);assert.equal(store.readPreviewRecipient(access.token,'approved'),null);assert.equal(store.previewIntroductions().find(row=>row.id===active.id).state,'revoked');
 process.env.NODE_ENV='production';assert.throws(()=>store.previewIntroductions());
 console.log('PASS local SQLite reopen persistence, exact copy, idempotency, held queue, recipient separation, revoked token denial, replay denial and production exclusion.');
}finally{delete process.env.PONDROOT_INTRODUCTION_PREVIEW_DIRECTORY;await rm(dir,{recursive:true,force:true});}
