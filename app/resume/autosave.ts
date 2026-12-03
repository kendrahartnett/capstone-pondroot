import {parseDraft,serializeDraft} from './draft-file';
import type {Draft} from './model';

export const AUTOSAVE_KEY='pondroot.guest-resume.v1';
export type GuestAutosave={draft:Draft;pendingAnswer:string;confirmedSkills:{name:string;category:'power'|'work';explanation:string}[]};

export function hasGuestWork(value:GuestAutosave){
 const d=value.draft;
 return Boolean(value.pendingAnswer.trim()||d.sourceFacts.length||d.introduction||d.skills.length||d.experiences.length||d.education.length||d.training.length||d.additionalSections.length||Object.values(d.contact).some(Boolean));
}
export function autosaveSignature(value:GuestAutosave){return JSON.stringify(value);}
export function readGuestAutosave(storage:Pick<Storage,'getItem'>):GuestAutosave|null{
 try{
  const raw=storage.getItem(AUTOSAVE_KEY);
  if(!raw||raw.length>1100000)return null;
  const saved=JSON.parse(raw);
  if(saved?.version!==1||typeof saved.draftFile!=='string'||typeof saved.pendingAnswer!=='string'||saved.pendingAnswer.length>2000||!Array.isArray(saved.confirmedSkills)||saved.confirmedSkills.length>60)return null;
  const confirmedSkills=saved.confirmedSkills.map((skill:unknown)=>{
   if(!skill||typeof skill!=='object')throw new Error('Invalid skill');
   const s=skill as Record<string,unknown>;
   if(typeof s.name!=='string'||s.name.length>200||!['power','work'].includes(String(s.category))||typeof s.explanation!=='string'||s.explanation.length>2000)throw new Error('Invalid skill');
   return {name:s.name,category:s.category as 'power'|'work',explanation:s.explanation};
  });
  const value={draft:parseDraft(saved.draftFile),pendingAnswer:saved.pendingAnswer,confirmedSkills};
  return hasGuestWork(value)?value:null;
 }catch{return null;}
}
export function writeGuestAutosave(storage:Pick<Storage,'setItem'|'removeItem'>,value:GuestAutosave){
 try{
  if(!hasGuestWork(value)){storage.removeItem(AUTOSAVE_KEY);return true;}
  storage.setItem(AUTOSAVE_KEY,JSON.stringify({version:1,draftFile:serializeDraft(value.draft),pendingAnswer:value.pendingAnswer,confirmedSkills:value.confirmedSkills}));
  return true;
 }catch{return false;}
}
export function clearGuestAutosave(storage:Pick<Storage,'removeItem'>){try{storage.removeItem(AUTOSAVE_KEY);return true;}catch{return false;}}
