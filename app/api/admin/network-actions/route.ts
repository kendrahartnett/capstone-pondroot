import 'server-only';
import { auth } from '@clerk/nextjs/server';
import { z } from 'zod';
import { adminAccess } from '../../../admin/access';
import { networkQuery } from '../../../admin/data';

export const runtime='nodejs';
const text=(min:number,max:number)=>z.string().trim().min(min).max(max);
const reason=text(5,300),id=z.uuid(),optionalText=(max:number)=>z.string().trim().max(max);
const actions=z.discriminatedUnion('action',[
 z.strictObject({action:z.literal('createOrganization'),legal:text(2,180),display:text(2,180),website:z.union([z.literal(''),z.url({protocol:/^https$/}).max(300)]),presence:text(10,1000),reason}),
 z.strictObject({action:z.literal('addRepresentative'),organizationId:id,name:text(2,120),role:text(2,120),email:z.email().max(254),authority:text(10,500),confirmed:z.boolean(),reason}),
 z.strictObject({action:z.literal('addEvidence'),organizationId:id,kind:z.enum(['identity','independent_presence','authority','other']),source:text(10,500),independent:optionalText(500),limitations:optionalText(500),reason}),
 z.strictObject({action:z.literal('reviewOrganization'),organizationId:id,decision:z.enum(['verified','rejected','needs_more_evidence']),findings:text(10,1000),limitations:optionalText(500),trigger:z.enum(['scheduled','material_change','complaint','initial']),reason}),
 z.strictObject({action:z.literal('decidePartnership'),organizationId:id,decision:z.enum(['approved','rejected','suspended','withdrawn']),reason}),
 z.strictObject({action:z.literal('createOpportunity'),organizationId:id,title:text(2,160),openingSource:text(10,500),duties:text(10,1500),compensation:text(2,200),location:text(2,200),requirements:text(5,1000),backgroundPolicy:text(5,1000),applicationProcess:text(5,1000),employerContact:text(3,254),reason}),
 z.strictObject({action:z.literal('decideOpportunity'),opportunityId:id,decision:z.enum(['confirmed','suspended','withdrawn']),reason})
 ,z.strictObject({action:z.literal('recordContact'),inquiryId:id,reason})
]);
const reply=(status:number,body:object)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});

export async function POST(request:Request){
 if(await adminAccess()!=='ready')return reply(403,{error:'Not authorized.'});
 if(request.headers.get('origin')!==new URL(request.url).origin)return reply(403,{error:'Not authorized.'});
 if(!request.headers.get('content-type')?.startsWith('application/json'))return reply(415,{error:'Use JSON.'});
 const subject=(await auth()).userId;if(!subject)return reply(403,{error:'Not authorized.'});
 try{
  const raw=await request.text();if(raw.length>4096)return reply(413,{error:'Request too large.'});
  const parsed=actions.safeParse(JSON.parse(raw));if(!parsed.success)return reply(400,{error:'Check the fields.'});
  const data=parsed.data;
  switch(data.action){
   case 'createOrganization':await networkQuery('select pondroot_network.create_organization($1,$2,$3,$4,$5,$6)',[subject,data.legal,data.display,data.website||null,data.presence,data.reason]);break;
   case 'addRepresentative':await networkQuery('select pondroot_network.add_representative($1,$2,$3,$4,$5,$6,$7,$8)',[subject,data.organizationId,data.name,data.role,data.email,data.authority,data.confirmed,data.reason]);break;
   case 'addEvidence':await networkQuery('select pondroot_network.add_evidence($1,$2,$3,$4,$5,$6,$7)',[subject,data.organizationId,data.kind,data.source,data.independent,data.limitations,data.reason]);break;
   case 'reviewOrganization':await networkQuery('select pondroot_network.review_organization($1,$2,$3,$4,$5,$6,$7)',[subject,data.organizationId,data.decision,data.findings,data.limitations,data.trigger,data.reason]);break;
   case 'decidePartnership':await networkQuery('select pondroot_network.decide_partnership($1,$2,$3,$4)',[subject,data.organizationId,data.decision,data.reason]);break;
   case 'createOpportunity':await networkQuery('select pondroot_network.create_opportunity($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)',[subject,data.organizationId,data.title,data.openingSource,data.duties,data.compensation,data.location,data.requirements,data.backgroundPolicy,data.applicationProcess,data.employerContact,data.reason]);break;
   case 'decideOpportunity':await networkQuery('select pondroot_network.decide_opportunity($1,$2,$3,$4)',[subject,data.opportunityId,data.decision,data.reason]);break;
   case 'recordContact':await networkQuery('select pondroot_network.record_partnership_contact($1,$2,$3)',[subject,data.inquiryId,data.reason]);break;
  }
  return reply(200,{saved:true});
 }catch{return reply(503,{error:'Private record could not be saved.'});}
}
