import {z} from 'zod';
export const introductionFields=['name','summary','skills','experience'] as const;
export const introductionSnapshotSchema=z.strictObject({
 name:z.string().max(120),summary:z.string().max(1500),
 skills:z.array(z.string().min(1).max(120)).max(8),experience:z.string().max(4000),
});
export type IntroductionSnapshot=z.infer<typeof introductionSnapshotSchema>;
export type IntroductionTarget={opportunityId:string;title:string;organization:string;recipientId:string;recipientName:string;recipientRole:string;version:number;eligible:boolean};
export type Introduction={id:string;requestId:string;ownerId:string;target:IntroductionTarget;snapshot:Partial<IntroductionSnapshot>;profileRevision:number;state:'approved'|'cancelled'|'revoked'|'expired';approvedAt:number;expiresAt:number;delivery:'not_sent'};
export function selectedIntroduction(snapshot:IntroductionSnapshot,fields:readonly typeof introductionFields[number][]){
 const parsed=introductionSnapshotSchema.parse(snapshot);
 return Object.fromEntries(introductionFields.filter(key=>fields.includes(key)).map(key=>[key,parsed[key]])) as Partial<IntroductionSnapshot>;
}
export function approveIntroduction(input:{id:string;requestId:string;ownerId:string;target:IntroductionTarget;snapshot:IntroductionSnapshot;fields:typeof introductionFields[number][];profileRevision:number;confirmed:boolean},now:number):Introduction{
 if(!input.confirmed||!input.target.eligible||!input.fields.length||input.profileRevision<1)throw new Error('Review required');
 return {id:input.id,requestId:input.requestId,ownerId:input.ownerId,target:structuredClone(input.target),snapshot:structuredClone(selectedIntroduction(input.snapshot,input.fields)),profileRevision:input.profileRevision,state:'approved',approvedAt:now,expiresAt:now+7*86400000,delivery:'not_sent'};
}
export function stopIntroduction(record:Introduction,ownerId:string,action:'cancelled'|'revoked'):Introduction{
 if(record.ownerId!==ownerId)throw new Error('Not authorized');
 if(record.state!=='approved')return record;
 return {...record,state:action};
}
export function introductionCanProceed(record:Introduction,ownerId:string,target:IntroductionTarget,profileRevision:number,sharing:'interested'|'paused'|'withdrawn'|'off',now:number){
 return record.ownerId===ownerId&&record.state==='approved'&&record.expiresAt>now&&sharing==='interested'&&profileRevision===record.profileRevision&&target.eligible&&JSON.stringify(target)===JSON.stringify(record.target);
}
// Non-delivering preview queue. A request key cannot silently replace prior consent.
export function enqueueIntroduction(records:Introduction[],next:Introduction){
 const existing=records.find(row=>row.ownerId===next.ownerId&&row.requestId===next.requestId);
 if(existing){if(JSON.stringify(existing.snapshot)!==JSON.stringify(next.snapshot)||JSON.stringify(existing.target)!==JSON.stringify(next.target)||existing.profileRevision!==next.profileRevision)throw new Error('Request changed');return records;}
 return [...records,next];
}
