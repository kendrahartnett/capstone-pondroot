import {z} from 'zod';
import type {Draft,ReviewedText} from './model';

const wording=z.strictObject({text:z.string().trim().min(1).max(2000),sourceFactIds:z.array(z.string()).min(1).max(20)});
// Concrete metadata is deliberately absent: the model writes sourced descriptions,
// while existing user-entered employers, dates and formal titles remain untouched.
export const aiDraftSchema=z.strictObject({
 summary:wording.nullable(),
 skills:z.array(wording).max(12),
 experiences:z.array(z.strictObject({bullets:z.array(wording).min(1).max(8)})).max(8),
 education:z.array(wording).max(8),
 training:z.array(wording).max(8),
 unresolvedIssues:z.array(z.string().trim().min(1).max(300)).max(1),
});
const unsupportedStructuredOutputKeywords=new Set(['minimum','maximum','multipleOf','minLength','maxLength','maxItems']);
// Anthropic rejects these raw JSON-schema validation keywords. The complete
// Zod schema above still validates every model response on Pondroot's server.
export const aiDraftProviderSchema=JSON.parse(JSON.stringify(z.toJSONSchema(aiDraftSchema,{target:'draft-7'}),(key,value)=>unsupportedStructuredOutputKeywords.has(key)?undefined:value));
export type AiDraft=z.infer<typeof aiDraftSchema>;
export function draftWordings(result:AiDraft){return [...(result.summary?[result.summary]:[]),...result.skills,...result.experiences.flatMap(e=>e.bullets),...result.education,...result.training];}
export function validateDraftSources(result:AiDraft,facts:{factId:string}[]){
 const ids=new Set(facts.map(f=>f.factId));
 return draftWordings(result).length>0&&draftWordings(result).every(w=>new Set(w.sourceFactIds).size===w.sourceFactIds.length&&w.sourceFactIds.every(id=>ids.has(id)));
}
export function composeDraft(base:Draft,result:AiDraft):Draft{
 const covered=new Set(result.experiences.flatMap(e=>e.bullets.flatMap(w=>w.sourceFactIds)));
 const additionalSections=base.additionalSections.map(section=>section.id==='discovery-answers'
  ? {...section,entries:section.entries.map(item=>item.origin==='user'&&item.sourceRefs.some(ref=>covered.has(ref.factId)&&base.sourceFacts.some(f=>f.id===ref.factId&&f.text===item.text))?{...item,included:false}:item)}
  : section);
 const make=(w:z.infer<typeof wording>):ReviewedText=>({id:crypto.randomUUID(),text:w.text,included:true,origin:'ai',sourceRefs:w.sourceFactIds.map(id=>({factId:id,factRevision:base.sourceFacts.find(f=>f.id===id)!.revision})),review:{state:'needs_review',reviewedContentRevision:null}});
 const additions={
  skills:result.skills.map(make),
  experiences:result.experiences.map(e=>({id:crypto.randomUUID(),included:true,isCurrent:false,sourceFactIds:[...new Set(e.bullets.flatMap(b=>b.sourceFactIds))],bullets:e.bullets.map(make)})),
  education:result.education.map(w=>({id:crypto.randomUUID(),included:true,sourceFactIds:w.sourceFactIds,details:[make(w)]})),
  training:result.training.map(w=>({id:crypto.randomUUID(),included:true,kind:'training' as const,sourceFactIds:w.sourceFactIds,details:[make(w)]})),
 };
 const next={...base,additionalSections,introduction:base.introduction?.text.trim()?base.introduction:result.summary?make(result.summary):base.introduction,skills:[...base.skills,...additions.skills],experiences:[...base.experiences,...additions.experiences],education:[...base.education,...additions.education],training:[...base.training,...additions.training]};
 if(next.skills.length>30||next.experiences.length>20||next.education.length>20||next.training.length>20||allWording(next).length>200)throw new Error('Draft limit');
 return next;
}
export function allWording(d:Draft):ReviewedText[]{return [...(d.introduction?[d.introduction]:[]),...d.skills,...d.experiences.flatMap(e=>e.bullets),...d.education.flatMap(e=>[...(e.credential?[e.credential]:[]),...e.details]),...d.training.flatMap(e=>[...(e.name?[e.name]:[]),...e.details]),...d.additionalSections.flatMap(e=>e.entries)];}
export function hasAi(d:Draft){return allWording(d).some(w=>w.included&&w.origin!=='user'&&w.text.trim());}
export function currentSources(w:ReviewedText,d:Draft){return w.origin==='user'||(w.sourceRefs.length>0&&w.sourceRefs.every(r=>d.sourceFacts.some(f=>f.id===r.factId&&f.revision===r.factRevision)));}
export function approveDraft(d:Draft):Draft{
 const accept=(w:ReviewedText):ReviewedText=>w.origin==='user'||!currentSources(w,d)?w:{...w,review:{state:'accepted',reviewedContentRevision:d.contentRevision}};
 return {...d,introduction:d.introduction?accept(d.introduction):undefined,skills:d.skills.map(accept),experiences:d.experiences.map(e=>({...e,bullets:e.bullets.map(accept)})),education:d.education.map(e=>({...e,credential:e.credential?accept(e.credential):undefined,details:e.details.map(accept)})),training:d.training.map(e=>({...e,name:e.name?accept(e.name):undefined,details:e.details.map(accept)})),additionalSections:d.additionalSections.map(e=>({...e,entries:e.entries.map(accept)}))};
}
