import {z} from 'zod';
import type {Draft,ReviewedText} from '../app/resume/model';

export const shareFields=['name','summary','skills','experience','education','preferences','resume','contact'] as const;
const text=(max:number)=>z.string().trim().max(max);
export const employmentProfileSchema=z.strictObject({
 name:text(120),summary:text(1500),experience:text(4000),education:text(2500),
 skills:z.array(z.strictObject({name:text(120).min(1),category:z.enum(['power','work']),explanation:text(500)})).max(8),
 interests:text(600),industries:text(600),jobTypes:text(600),location:text(300),
 hours:z.enum(['unspecified','full_time','part_time','either']),availability:text(600),
 resumeId:z.uuid().nullable(),resumeRevision:z.number().int().positive().nullable(),
 contact:text(300),sharing:z.enum(['off','interested','paused','withdrawn']),
 scope:z.array(z.enum(shareFields)).max(8).refine(items=>new Set(items).size===items.length),
}).refine(data=>(data.resumeId===null)===(data.resumeRevision===null),'Résumé version required');
export type EmploymentProfile=z.infer<typeof employmentProfileSchema>;
export const profileSaveSchema=z.strictObject({revision:z.number().int().nonnegative(),confirmed:z.literal(true),profile:employmentProfileSchema});
export const privacyActionSchema=z.strictObject({action:z.literal('privacy'),sharing:z.enum(['paused','withdrawn'])});
export const emptyEmploymentProfile=():EmploymentProfile=>({name:'',summary:'',experience:'',education:'',skills:[],interests:'',industries:'',jobTypes:'',location:'',hours:'unspecified',availability:'',resumeId:null,resumeRevision:null,contact:'',sharing:'off',scope:[]});

// Automatic reuse excludes pending AI. The candidate may explicitly REVIEW a
// proposal with current evidence; it remains local until confirmed and saved.
export function resumeProfileContent(draft:Draft,forExplicitReview=false){
 const usable=(item:ReviewedText)=>item.included&&item.text.trim()&&(item.origin==='user'||((item.review.state==='accepted'||forExplicitReview)&&item.sourceRefs.length>0&&item.sourceRefs.every(ref=>draft.sourceFacts.some(fact=>fact.id===ref.factId&&fact.revision===ref.factRevision))));
 return {
  summary:draft.introduction&&usable(draft.introduction)?draft.introduction.text:'',
  experience:draft.experiences.filter(item=>item.included).map(item=>[item.title,item.organization,...item.bullets.filter(usable).map(text=>text.text)].filter(Boolean).join(' · ')).join('\n').slice(0,4000),
  education:[...draft.education.filter(item=>item.included).map(item=>[item.credential&&usable(item.credential)?item.credential.text:'',item.institution,...item.details.filter(usable).map(text=>text.text)].filter(Boolean).join(' · ')),...draft.training.filter(item=>item.included).map(item=>[item.name&&usable(item.name)?item.name.text:'',item.issuer,...item.details.filter(usable).map(text=>text.text)].filter(Boolean).join(' · '))].filter(Boolean).join('\n').slice(0,2500),
 };
}

// This is a candidate-only preview. No URL, recipient or dispatch capability.
export function shareableProfile(profile:EmploymentProfile){
 const allowed=new Set(profile.scope);
 return Object.fromEntries(Object.entries({name:profile.name,summary:profile.summary,skills:profile.skills,experience:profile.experience,education:profile.education,preferences:{interests:profile.interests,industries:profile.industries,jobTypes:profile.jobTypes,location:profile.location,hours:profile.hours,availability:profile.availability},resume:profile.resumeId,contact:profile.contact}).filter(([key])=>allowed.has(key as typeof shareFields[number])));
}
