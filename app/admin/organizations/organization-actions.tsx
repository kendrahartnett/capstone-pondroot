import {AdminActionForm} from '../action-form';

const reason={name:'reason',label:'Reason for this action',required:true,minLength:5,maxLength:300};
export function NewOrganization(){return <AdminActionForm title="Add a private organization" action="createOrganization" fields={[
 {name:'legal',label:'Legal organization name',required:true,minLength:2,maxLength:180},
 {name:'display',label:'Display name',required:true,minLength:2,maxLength:180},
 {name:'website',label:'Official website (optional)',kind:'url',maxLength:300},
 {name:'presence',label:'How was the organization’s presence established?',kind:'textarea',required:true,minLength:10,maxLength:1000},reason
 ]}/>;}

export function OrganizationActions({id}:{id:string}){const fixed={organizationId:id};return <div>
 <AdminActionForm title="Record a representative" action="addRepresentative" fixed={fixed} fields={[
  {name:'name',label:'Representative name',required:true,minLength:2,maxLength:120},{name:'role',label:'Role',required:true,minLength:2,maxLength:120},
  {name:'email',label:'Work email',kind:'email',required:true,maxLength:254},{name:'authority',label:'How was their authority confirmed?',kind:'textarea',required:true,minLength:10,maxLength:500},
  {name:'confirmed',label:'Authority confirmed after independent review',kind:'checkbox'},reason
 ]}/>
 <AdminActionForm title="Record verification evidence" action="addEvidence" fixed={fixed} fields={[
  {name:'kind',label:'Evidence type',kind:'select',required:true,options:[{value:'identity',label:'Organization identity'},{value:'independent_presence',label:'Independent presence'},{value:'authority',label:'Representative authority'},{value:'other',label:'Other'}]},
  {name:'source',label:'Evidence source and date',kind:'textarea',required:true,minLength:10,maxLength:500},
  {name:'independent',label:'Independent confirmation (when available)',kind:'textarea',maxLength:500},
  {name:'limitations',label:'Limitations',kind:'textarea',maxLength:500},reason
 ]}/>
 <AdminActionForm title="Review employer identity" action="reviewOrganization" fixed={fixed} fields={[
  {name:'decision',label:'Identity decision',kind:'select',required:true,options:[{value:'verified',label:'Verified'},{value:'rejected',label:'Rejected'},{value:'needs_more_evidence',label:'Needs more evidence'}]},
  {name:'trigger',label:'Review trigger',kind:'select',required:true,options:[{value:'initial',label:'Initial'},{value:'scheduled',label:'Scheduled'},{value:'material_change',label:'Material change'},{value:'complaint',label:'Credible complaint'}]},
  {name:'findings',label:'Findings',kind:'textarea',required:true,minLength:10,maxLength:1000},
  {name:'limitations',label:'Limitations',kind:'textarea',maxLength:500},reason
 ]}/>
 <AdminActionForm title="Decide partnership status" action="decidePartnership" fixed={fixed} fields={[
  {name:'decision',label:'Decision',kind:'select',required:true,options:[{value:'approved',label:'Approve privately'},{value:'rejected',label:'Reject'},{value:'suspended',label:'Suspend'},{value:'withdrawn',label:'Withdraw'}]},reason
 ]}/>
 <AdminActionForm title="Add a private opportunity" action="createOpportunity" fixed={fixed} fields={[
  {name:'title',label:'Job title',required:true,minLength:2,maxLength:160},
  {name:'openingSource',label:'How was the genuine opening confirmed?',kind:'textarea',required:true,minLength:10,maxLength:500},
  {name:'duties',label:'Duties',kind:'textarea',required:true,minLength:10,maxLength:1500},
  {name:'compensation',label:'Compensation',required:true,minLength:2,maxLength:200},
  {name:'location',label:'Location',required:true,minLength:2,maxLength:200},
  {name:'requirements',label:'Requirements',kind:'textarea',required:true,minLength:5,maxLength:1000},
  {name:'backgroundPolicy',label:'Background-check policy',kind:'textarea',required:true,minLength:5,maxLength:1000},
  {name:'applicationProcess',label:'Application process',kind:'textarea',required:true,minLength:5,maxLength:1000},
  {name:'employerContact',label:'Employer contact',required:true,minLength:3,maxLength:254},reason
 ]}/>
 </div>;}
