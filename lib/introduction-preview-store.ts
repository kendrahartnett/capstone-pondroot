import 'server-only';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {approveIntroduction,enqueueIntroduction,stopIntroduction,type Introduction,type IntroductionSnapshot,type IntroductionTarget,introductionFields} from './introduction';
export const previewTarget:IntroductionTarget={opportunityId:'sample-cafe',title:'Food Service Team Member',organization:'Willowstone Café',recipientId:'sample-contact',recipientName:'Alex Rivera',recipientRole:'Hiring manager',version:1,eligible:true};
export const previewSnapshot:IntroductionSnapshot={name:'Jordan Example',summary:'Worker with experience preparing food and helping customers.',skills:['Communication','Food preparation'],experience:'Prepared food, cleaned work areas and helped customers at a community kitchen.'};
type PreviewRecord=Introduction&{queue:'held'|'blocked'|'cancelled';checks:number};
const hash=(value:string)=>createHash('sha256').update(value).digest('hex');
function database(){
 if(process.env.NODE_ENV!=='development')throw new Error('Local preview only');
 const directory=process.env.PONDROOT_INTRODUCTION_PREVIEW_DIRECTORY||join(process.cwd(),'local-data','introduction-preview');mkdirSync(directory,{recursive:true});
 const db=new DatabaseSync(join(directory,'synthetic.sqlite'));db.exec('PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS synthetic_introductions(id TEXT PRIMARY KEY, record TEXT NOT NULL, access_hash TEXT, access_until INTEGER); CREATE TABLE IF NOT EXISTS synthetic_privacy(id INTEGER PRIMARY KEY CHECK(id=1),paused INTEGER NOT NULL DEFAULT 0); INSERT OR IGNORE INTO synthetic_privacy(id) VALUES(1);');return db;
}
export function previewIntroductions(){const db=database();try{return db.prepare('SELECT record FROM synthetic_introductions ORDER BY rowid DESC').all().map(row=>JSON.parse(String(row.record)) as PreviewRecord);}finally{db.close();}}
export function previewPaused(){const db=database();try{return db.prepare('SELECT paused FROM synthetic_privacy WHERE id=1').get()?.paused===1;}finally{db.close();}}
export function changePreview(input:{action:string;id?:string;requestId?:string;fields?:typeof introductionFields[number][]}){
 const db=database();try{
  db.exec('BEGIN IMMEDIATE');
  if(input.action==='pause_all'||input.action==='resume'){
   db.prepare('UPDATE synthetic_privacy SET paused=? WHERE id=1').run(input.action==='pause_all'?1:0);
   if(input.action==='pause_all')for(const row of db.prepare('SELECT id,record FROM synthetic_introductions').all()){
    const record=JSON.parse(String(row.record)) as PreviewRecord;
    if(record.state==='approved')db.prepare('UPDATE synthetic_introductions SET record=?,access_hash=NULL,access_until=NULL WHERE id=?').run(JSON.stringify({...record,state:'revoked',queue:'cancelled'}),String(row.id));
   }
   db.exec('COMMIT');return {saved:true};
  }
  if(input.action==='approve'){
   if(db.prepare('SELECT paused FROM synthetic_privacy WHERE id=1').get()?.paused===1)throw new Error('Introductions paused');
   const next=approveIntroduction({id:randomUUID(),requestId:input.requestId!,ownerId:'synthetic-owner',target:previewTarget,snapshot:previewSnapshot,fields:input.fields!,profileRevision:1,confirmed:true},Date.now());
   const records=db.prepare('SELECT record FROM synthetic_introductions').all().map(row=>JSON.parse(String(row.record)) as PreviewRecord);
   const updated=enqueueIntroduction(records,next);if(updated.length===records.length){db.exec('COMMIT');return {saved:true};}
   if(records.length>=30)throw new Error('Clear the sample records first');
   db.prepare('INSERT INTO synthetic_introductions(id,record) VALUES(?,?)').run(next.id,JSON.stringify({...next,queue:'held',checks:0}));
  }else{
   const row=db.prepare('SELECT record FROM synthetic_introductions WHERE id=?').get(input.id!);if(!row)throw new Error('Not found');
   let record=JSON.parse(String(row.record)) as PreviewRecord;
   if(input.action==='cancel'||input.action==='revoke'){record={...record,...stopIntroduction(record,'synthetic-owner',input.action==='cancel'?'cancelled':'revoked'),queue:'cancelled'};db.prepare('UPDATE synthetic_introductions SET access_hash=NULL,access_until=NULL WHERE id=?').run(record.id);}
   else if(input.action==='check_queue'){record={...record,checks:record.checks+1,queue:record.state==='approved'&&record.expiresAt>Date.now()?'held':'blocked'};}
   else if(input.action==='issue_access'){
    if(record.state!=='approved'||record.expiresAt<=Date.now())throw new Error('Unavailable');
    const token=randomBytes(32).toString('base64url');db.prepare('UPDATE synthetic_introductions SET access_hash=?,access_until=? WHERE id=?').run(hash(token),Date.now()+10*60000,record.id);db.exec('COMMIT');return {token};
   }else throw new Error('Unknown action');
   db.prepare('UPDATE synthetic_introductions SET record=? WHERE id=?').run(JSON.stringify(record),record.id);
  }
  db.exec('COMMIT');return {saved:true};
 }catch(error){db.exec('ROLLBACK');throw error;}finally{db.close();}
}
export function readPreviewRecipient(token:string,recipient:'approved'|'different'){
 const db=database();try{
  if(db.prepare('SELECT paused FROM synthetic_privacy WHERE id=1').get()?.paused===1)return null;
  if(recipient!=='approved')return null;
  const row=db.prepare('SELECT record,access_until FROM synthetic_introductions WHERE access_hash=?').get(hash(token));if(!row||Number(row.access_until)<=Date.now())return null;
  const record=JSON.parse(String(row.record)) as PreviewRecord;if(record.state!=='approved'||record.expiresAt<=Date.now())return null;
  return {target:record.target,snapshot:record.snapshot};
 }finally{db.close();}
}
