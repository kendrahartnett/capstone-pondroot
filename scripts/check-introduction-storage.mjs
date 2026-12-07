import assert from 'node:assert/strict';
import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {PGlite} from '@electric-sql/pglite';
const candidate=new PGlite(),network=new PGlite();
const temporary=await mkdtemp(join(tmpdir(),'pondroot-intro-storage-'));
let passed=0;
const pass=label=>{passed++;console.log('PASS '+label);};
async function c(sql,values=[]){await candidate.exec('RESET ROLE');return candidate.query(sql,values);}
async function n(sql,values=[]){await network.exec('RESET ROLE');return network.query(sql,values);}
const id='00000000-0000-4000-8000-000000000001',org='00000000-0000-4000-8000-000000000010',rep='00000000-0000-4000-8000-000000000011';
try{
 await candidate.exec(`CREATE ROLE pondroot_candidate_runtime NOLOGIN;CREATE SCHEMA pondroot_candidate;CREATE TABLE pondroot_candidate."user"(id text PRIMARY KEY);CREATE TABLE pondroot_candidate.candidate_resume(id uuid PRIMARY KEY,user_id text,revision int);GRANT USAGE ON SCHEMA pondroot_candidate TO pondroot_candidate_runtime;GRANT SELECT ON pondroot_candidate.candidate_resume TO pondroot_candidate_runtime;`);
 for(const file of ['candidate-employment-profile.sql','candidate-introductions.sql'])await candidate.exec(await readFile('db/'+file,'utf8'));
 // Idempotent re-application must preserve state.
 await candidate.exec(await readFile('db/candidate-introductions.sql','utf8'));
 await candidate.exec(await readFile('db/candidate-introduction-hardening.sql','utf8'));
 await candidate.exec(await readFile('db/candidate-introduction-hardening.sql','utf8'));
 for(const file of ['network-admin.sql','network-foundation.sql'])await network.exec(await readFile('db/'+file,'utf8'));
 await network.exec('CREATE ROLE pondroot_network_app NOLOGIN;');
 for(const file of ['network-publication.sql','network-publication-review.sql','network-introduction-target.sql'])await network.exec(await readFile('db/'+file,'utf8'));
 await network.exec(`INSERT INTO pondroot_network.partner_organization(id,legal_name,display_name,identity_status,partnership_status,verified_at,review_due_at,relationship_review_due_at) VALUES('${org}','Synthetic Employer','Synthetic Employer','verified','approved',now(),now()+interval '30 days',now()+interval '30 days');
 INSERT INTO pondroot_network.partner_representative(id,organization_id,name,role,work_email,authority_source,authority_confirmed_at,status) VALUES('${rep}','${org}','Synthetic Contact','Manager','hiring@example.invalid','Synthetic evidence',now(),'confirmed');
 INSERT INTO pondroot_network.verification_evidence(organization_id,kind,source_reference,observed_at,independent_confirmation,reviewer_subject,next_review_at) VALUES('${org}','identity','Synthetic source',now(),'Synthetic confirmation','synthetic-admin',now()+interval '30 days');
 INSERT INTO pondroot_network.opportunity(id,organization_id,representative_id,title,genuine_opening_source,duties,compensation,location,requirements,background_check_policy,application_process,employer_contact,status,confirmed_at,reconfirm_due_at,expires_at) VALUES('${id}','${org}','${rep}','Synthetic role','Synthetic source','Synthetic duties','Example pay','Example location','Example requirements','Example policy','Example process','hiring@example.invalid','confirmed',now(),now()+interval '20 days',now()+interval '20 days');
 INSERT INTO pondroot_network.public_listing(opportunity_id,approved_by,approved_at,privacy_communication_acknowledged_at,status) VALUES('${id}','synthetic-admin',now(),now(),'published');`);
 await candidate.exec(`INSERT INTO pondroot_candidate."user" VALUES('owner'),('other');`);
 const profile={name:'Synthetic Candidate',summary:'Prepared food.',skills:[{name:'Food preparation',category:'work',explanation:'Prepared food.'}],experience:'Community kitchen.',education:'',interests:'',industries:'',jobTypes:'',location:'',hours:'unspecified',availability:'',resumeId:null,resumeRevision:null,contact:'private@example.invalid',sharing:'interested',scope:['name','summary','skills','experience']};
 await c('INSERT INTO pondroot_candidate.employment_profile(user_id,profile) VALUES($1,$2)', ['owner',JSON.stringify(profile)]);
 pass('candidate and network migrations apply separately and candidate migration reapplies');
 await network.exec('SET ROLE pondroot_network_public');await assert.rejects(network.query('select * from pondroot_network.lock_introduction_target($1)',[id]));await network.exec('RESET ROLE;SET ROLE pondroot_network_introductions');await assert.rejects(network.query('select * from pondroot_network.partner_representative'));assert.equal((await network.query('select * from pondroot_network.lock_introduction_target($1)',[id])).rows.length,1);await network.exec('RESET ROLE');pass('private target role only, no direct table access or public contact access');
 function adapter(db,role){const query=async(sql,values=[])=>{if(db===network&&sql==='SELECT 1'&&globalThis.__introStorage?.failLease)throw new Error('synthetic network lease lost');const r=await db.query(sql,values);return {...r,rowCount:r.affectedRows??r.rows.length};};return {connect:async()=>{await db.exec('SET ROLE '+role);return {query,release(){}};},query:async(sql,values=[])=>{await db.exec('SET ROLE '+role);return query(sql,values);}};}
 globalThis.__introStorage={candidate:adapter(candidate,'pondroot_candidate_runtime'),network:adapter(network,'pondroot_network_introductions')};
 await build({entryPoints:['lib/introduction-store.ts'],bundle:true,platform:'node',format:'esm',outfile:join(temporary,'service.mjs'),plugins:[{name:'isolated-postgres',setup(b){b.onResolve({filter:/^server-only$|^pg$|candidate-db$/},a=>({path:a.path,namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:a.path==='server-only'?'':a.path==='pg'?'export class Pool {connect(){return globalThis.__introStorage.network.connect()}}':'export function candidatePool(){return globalThis.__introStorage.candidate}'}));}}]});
 const service=await import(pathToFileURL(join(temporary,'service.mjs')));
 process.env.NETWORK_INTRODUCTION_DATABASE_URL='synthetic-test-only';
 const prepare={action:'prepare',requestId:'00000000-0000-4000-8000-000000000020',opportunityId:id,profileRevision:1,fields:['summary','skills']};
 const saved=await service.changeIntroduction('owner',prepare);const records=await service.listIntroductions('owner');assert.equal(records.length,1);assert.deepEqual(records[0].snapshot,{summary:'Prepared food.',skills:['Food preparation']});assert.ok(!JSON.stringify(records).includes('private@example.invalid'));assert.ok(!JSON.stringify(records).includes('hiring@example.invalid'));assert.equal((await service.listIntroductions('other')).length,0);pass('private prepare persists only chosen fields and list is owner-scoped');
 assert.equal((await service.changeIntroduction('owner',prepare)).id,saved.id);await assert.rejects(service.changeIntroduction('owner',{...prepare,fields:['name']}));pass('request idempotency preserves exact copy and rejects changed replay');
 globalThis.__introStorage.failLease=true;await assert.rejects(service.changeIntroduction('owner',{...prepare,requestId:'00000000-0000-4000-8000-000000000025'}));globalThis.__introStorage.failLease=false;assert.equal((await service.listIntroductions('owner')).length,1);pass('lost network lease rolls back prepared snapshot before commit');

 await assert.rejects(service.changeIntroduction('other',{action:'approve',id:saved.id,confirmed:true}));
 await service.changeIntroduction('owner',{action:'approve',id:saved.id,confirmed:true});await service.changeIntroduction('owner',{action:'approve',id:saved.id,confirmed:true});assert.equal((await c('SELECT count(*)::int AS count FROM pondroot_candidate.introduction_outbox')).rows[0].count,1);pass('approval and outbox are owner-bound and duplicate approval cannot duplicate queue');
 await candidate.exec('SET ROLE pondroot_candidate_runtime');await assert.rejects(candidate.query('UPDATE pondroot_candidate.introduction SET snapshot=$1 WHERE id=$2',[JSON.stringify({name:'tampered'}),saved.id]));await assert.rejects(candidate.query('UPDATE pondroot_candidate.introduction SET access_hash=$1 WHERE id=$2',['tampered',saved.id]));await candidate.exec('RESET ROLE');pass('runtime cannot change approved payload or mint recipient access');
 await c('DELETE FROM pondroot_candidate.introduction_limit');
 await service.changeIntroduction('owner',{action:'check_queue',id:saved.id});assert.equal((await service.listIntroductions('owner'))[0].queue_state,'held');assert.equal(service.realIntroductionDeliveryEnabled,false);pass('queue checks hold with delivery disabled');
 const token='a'.repeat(43),hash=createHash('sha256').update(token).digest('hex');await c("UPDATE pondroot_candidate.introduction SET access_hash=$1,access_expires_at=now()+interval '10 minutes' WHERE id=$2",[hash,saved.id]);
 await assert.rejects(service.readEmployerIntroduction(token,'other@example.invalid'));
 const view=await service.readEmployerIntroduction(token,'hiring@example.invalid');assert.deepEqual(view.snapshot,{summary:'Prepared food.',skills:['Food preparation']});assert.deepEqual(Object.keys(view).sort(),['expiresAt','snapshot','target']);pass('token plus correct recipient required; employer gets only exact copy');
 globalThis.__introStorage.failLease=true;await assert.rejects(service.readEmployerIntroduction(token,'hiring@example.invalid'));globalThis.__introStorage.failLease=false;pass('lost network lease denies recipient response');

 await c("UPDATE pondroot_candidate.introduction SET access_expires_at=now()-interval '1 second' WHERE id=$1",[saved.id]);await assert.rejects(service.readEmployerIntroduction(token,'hiring@example.invalid'));await c("UPDATE pondroot_candidate.introduction SET access_expires_at=now()+interval '10 minutes' WHERE id=$1",[saved.id]);pass('expired recipient token cannot read a stored copy');
 await c('DELETE FROM pondroot_candidate.introduction_limit');await service.changeIntroduction('owner',{action:'revoke',id:saved.id});await assert.rejects(service.readEmployerIntroduction(token,'hiring@example.invalid'));await assert.rejects(service.changeIntroduction('owner',{action:'approve',id:saved.id,confirmed:true}));assert.equal((await service.listIntroductions('owner'))[0].queue_state,'cancelled');pass('revocation blocks access, queue and approval replay');
 await c('DELETE FROM pondroot_candidate.introduction_limit');
 const second=await service.changeIntroduction('owner',{...prepare,requestId:'00000000-0000-4000-8000-000000000021'});
 await n("UPDATE pondroot_network.partner_representative SET name='Changed contact' WHERE id=$1",[rep]);await assert.rejects(service.changeIntroduction('owner',{action:'approve',id:second.id,confirmed:true}));pass('changed recipient invalidates previously reviewed target');
 await n("UPDATE pondroot_network.partner_representative SET name='Synthetic Contact' WHERE id=$1",[rep]);await assert.rejects(service.changeIntroduction('owner',{action:'approve',id:second.id,confirmed:true}));pass('restoring old contact details cannot revive earlier consent');
 await n("UPDATE pondroot_network.partner_organization SET suspension_status='suspended' WHERE id=$1",[org]);await assert.rejects(service.changeIntroduction('owner',{...prepare,requestId:'00000000-0000-4000-8000-000000000022'}));pass('suspended partner blocks new introductions');
 await c('DELETE FROM pondroot_candidate.introduction_limit');
 for(let count=0;count<10;count++)await assert.rejects(service.changeIntroduction('owner',{action:'check_queue',id:'00000000-0000-4000-8000-000000000099'}));
 await assert.rejects(service.changeIntroduction('owner',{action:'check_queue',id:saved.id}),error=>error.status===429);pass('failed attempts consume per-account mutation allowance');
 await service.changeIntroduction('owner',{action:'revoke',id:second.id});assert.equal((await service.listIntroductions('owner')).find(row=>row.id===second.id).state,'revoked');pass('exhausted normal quota does not block privacy revocation');
 await candidate.exec('SET ROLE pondroot_candidate_runtime');
 await assert.rejects(candidate.query("INSERT INTO pondroot_candidate.introduction(id,user_id,request_id,opportunity_id,target,target_fingerprint,recipient_email_hash,snapshot,profile_revision,access_hash) VALUES('00000000-0000-4000-8000-000000000080','other','00000000-0000-4000-8000-000000000081',$1,'{}','test','test','{}',1,'forged')",[id]));
 await assert.rejects(candidate.query("UPDATE pondroot_candidate.introduction_outbox SET state='held' WHERE introduction_id=$1",[saved.id]));
 await candidate.exec('RESET ROLE');pass('runtime INSERT cannot mint access and terminal queue cannot be revived');
 await c('DELETE FROM pondroot_candidate.introduction_limit');
 await n("UPDATE pondroot_network.partner_organization SET suspension_status='none' WHERE id=$1",[org]);
 const active=await service.changeIntroduction('owner',{...prepare,requestId:'00000000-0000-4000-8000-000000000023'});await service.changeIntroduction('owner',{action:'approve',id:active.id,confirmed:true});
 await c('INSERT INTO pondroot_candidate.employment_profile(user_id,profile) VALUES($1,$2)',['other',JSON.stringify(profile)]);
 const otherIntro=await service.changeIntroduction('other',{...prepare,requestId:'00000000-0000-4000-8000-000000000024'});await service.changeIntroduction('other',{action:'approve',id:otherIntro.id,confirmed:true});
 const activeToken='b'.repeat(43);await c("UPDATE pondroot_candidate.introduction SET access_hash=$1,access_expires_at=now()+interval '10 minutes' WHERE id=$2",[createHash('sha256').update(activeToken).digest('hex'),active.id]);assert.ok(await service.readEmployerIntroduction(activeToken,'hiring@example.invalid'));
 await service.changeIntroduction('owner',{action:'pause_all',confirmed:true});
 assert.equal((await service.listIntroductions('owner')).find(row=>row.id===active.id).state,'revoked');assert.equal((await service.listIntroductions('other'))[0].state,'approved');await assert.rejects(service.readEmployerIntroduction(activeToken,'hiring@example.invalid'));

 assert.equal((await c("SELECT profile->>'sharing' AS sharing FROM pondroot_candidate.employment_profile WHERE user_id='owner'")).rows[0].sharing,'paused');
 await assert.rejects(service.readEmployerIntroduction(token,'hiring@example.invalid'));pass('stop-all persists paused preference and denies recipient access');

 await c("INSERT INTO pondroot_candidate.introduction(id,user_id,request_id,opportunity_id,target,target_fingerprint,recipient_email_hash,snapshot,profile_revision,expires_at) VALUES('00000000-0000-4000-8000-000000000090','other','00000000-0000-4000-8000-000000000091',$1,'{}','expired','expired','{}',1,now()-interval '1 day')",[id]);
 await c("INSERT INTO pondroot_candidate.introduction_limit(subject,day_start) VALUES('recipient:expired',(now() AT TIME ZONE 'UTC')::date-3)");
 await c('SELECT pondroot_candidate.cleanup_introductions()');assert.equal((await c("SELECT count(*)::int AS count FROM pondroot_candidate.introduction WHERE id='00000000-0000-4000-8000-000000000090'")).rows[0].count,0);assert.equal((await c("SELECT count(*)::int AS count FROM pondroot_candidate.introduction_limit WHERE subject='recipient:expired'")).rows[0].count,0);pass('cleanup removes expired snapshots and obsolete rate counters');
 await c('DELETE FROM pondroot_candidate."user" WHERE id=$1',['owner']);assert.equal((await c('SELECT count(*)::int AS count FROM pondroot_candidate.introduction')).rows[0].count,1);assert.equal((await c('SELECT count(*)::int AS count FROM pondroot_candidate.introduction_outbox')).rows[0].count,1);assert.equal((await c("SELECT count(*)::int AS count FROM pondroot_candidate.introduction_limit WHERE subject IN ('candidate:owner','privacy:owner')")).rows[0].count,0);pass('account deletion cascades snapshots/outbox and clears account rate key');
 console.log(`${passed} isolated PostgreSQL/service checks passed; no production or external provider connection.`);
}finally{delete globalThis.__introStorage;await candidate.close();await network.close();await rm(temporary,{recursive:true,force:true});}
