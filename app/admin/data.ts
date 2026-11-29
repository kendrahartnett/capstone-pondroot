import 'server-only';
import { Pool, type QueryResultRow } from 'pg';

export type Inquiry = { id:string; organization_name:string; contact_name:string; work_email:string; website:string|null; contact_role:string; partnership_interest:string; message:string; status:string; created_at:Date; delete_after:Date|null };
export type Overview = { partnership_inquiries:number;candidate_support_inquiries:number;general_contact_inquiries:number;organizations:number;opportunities:number;reviews_due:number };
export type Organization = {id:string;legal_name:string;display_name:string;identity_status:string;partnership_status:string;suspension_status:string;review_due_at:Date|null;relationship_review_due_at:Date|null;review_due:boolean};
export type Opportunity = {id:string;organization_name:string;title:string;status:string;reconfirm_due_at:Date|null;expires_at:Date|null;review_due:boolean};
export type Decision = {actor_subject:string;action_code:string;target_type:string;target_id:string;outcome:string;reason_code:string;occurred_at:Date};
export type CandidateSupport = {id:string;name:string|null;reply_email:string|null;response_requested:boolean;help_type:string;message:string;preferred_contact_method:string|null;status:string;created_at:Date;next_review_at:Date;delete_after:Date|null};
export type GeneralContact = {id:string;name:string|null;reply_email:string|null;response_requested:boolean;category:string;message:string;status:string;created_at:Date;last_meaningful_contact_at:Date|null;delete_after:Date};
export type DueReview = {kind:'employer_verification'|'partnership_relationship'|'opportunity'|'candidate_support';record_id:string;label:string;due_at:Date};
export type Representative = {id:string;name:string;role:string;work_email:string;authority_source:string;authority_confirmed_at:Date|null;status:string};
export type VerificationEvidence = {id:string;kind:string;source_reference:string;observed_at:Date;independent_confirmation:string|null;limitations:string|null;reviewer_subject:string;next_review_at:Date};
export type VerificationReview = {id:string;decision:string;findings:string;limitations:string|null;trigger:string;reviewed_at:Date;next_review_at:Date;reviewer_subject:string};
export type RetentionStatus = {last_success:Date;partnership_due:number;candidate_due:number;general_due:number;organization_due:number;unresolved_support_due:number;healthy:boolean};

export async function networkQuery<T extends QueryResultRow>(statement:string,values:unknown[]):Promise<T[]> {
  if (!process.env.NETWORK_DATABASE_URL) throw new Error('Network database is not configured');
  const pool = new Pool({connectionString:process.env.NETWORK_DATABASE_URL,max:1,connectionTimeoutMillis:3000});
  try { const result = await pool.query<T>(statement,values); return result.rows; }
  finally { await pool.end(); }
}

export async function overview(subject:string):Promise<Overview> {
  const rows=await networkQuery<Overview>('select * from pondroot_network.admin_overview_v2($1)',[subject]);
  if (!rows[0]) throw new Error('No network overview');
  return rows[0];
}

export async function inquiries(subject:string):Promise<Inquiry[]> {
  return networkQuery<Inquiry>('select * from pondroot_network.list_partnership_inquiries($1)',[subject]);
}
export const organizations=(subject:string)=>networkQuery<Organization>('select * from pondroot_network.list_organizations($1)',[subject]);
export const opportunities=(subject:string)=>networkQuery<Opportunity>('select * from pondroot_network.list_opportunities($1)',[subject]);
export const decisions=(subject:string)=>networkQuery<Decision>('select * from pondroot_network.list_decisions($1)',[subject]);
export const candidateSupport=(subject:string)=>networkQuery<CandidateSupport>('select * from pondroot_network.list_candidate_support($1)',[subject]);
export const generalContact=(subject:string)=>networkQuery<GeneralContact>('select * from pondroot_network.list_general_contact($1)',[subject]);
export const dueReviews=(subject:string)=>networkQuery<DueReview>('select * from pondroot_network.list_due_reviews($1)',[subject]);
export const representatives=(subject:string,organizationId:string)=>networkQuery<Representative>('select * from pondroot_network.list_representatives($1,$2)',[subject,organizationId]);
export const verificationEvidence=(subject:string,organizationId:string)=>networkQuery<VerificationEvidence>('select * from pondroot_network.list_verification_evidence($1,$2)',[subject,organizationId]);
export const verificationReviews=(subject:string,organizationId:string)=>networkQuery<VerificationReview>('select * from pondroot_network.list_verification_reviews($1,$2)',[subject,organizationId]);
export async function organization(subject:string,organizationId:string):Promise<Organization|null>{
 const rows=await networkQuery<Organization>('select * from pondroot_network.get_organization($1,$2)',[subject,organizationId]);
 return rows[0]??null;
}
export async function retentionStatus(subject:string):Promise<RetentionStatus|null>{
 const rows=await networkQuery<Omit<RetentionStatus,'healthy'>>('select * from pondroot_network.retention_status($1)',[subject]);
 const row=rows[0];
 return row?{...row,healthy:Date.now()-new Date(row.last_success).getTime()<2*60*60*1000}:null;
}
