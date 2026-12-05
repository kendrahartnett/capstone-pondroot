import {notFound} from 'next/navigation';
import EmploymentProfileEditor from '../profile-editor';
import {emptyDraft,authored} from '../../../resume/model';
import {serializeDraft} from '../../../resume/draft-file';
import '../../my-space.css';
import '../profile.css';
export const dynamic='force-dynamic';
export default function Preview(){
 if(process.env.NODE_ENV!=='development')notFound();
 const draft=emptyDraft();draft.introduction=authored('Dependable worker with experience preparing guest rooms.');
 draft.experiences=[{id:'demo-experience',included:true,title:'Housekeeping',isCurrent:false,sourceFactIds:[],bullets:[authored('Cleaned guest rooms and helped teammates prepare rooms for check-in.')]}];
 return <EmploymentProfileEditor enabled previewWork={{resumes:[{id:'00000000-0000-4000-8000-000000000001',title:'Hospitality résumé',draft:serializeDraft(draft),revision:1,updated_at:'2026-12-04T12:00:00Z'}],skills:[{id:'00000000-0000-4000-8000-000000000002',name:'Teamwork',category:'power',explanation:'Helped teammates prepare guest rooms.'},{id:'00000000-0000-4000-8000-000000000003',name:'Room cleaning',category:'work',explanation:'Cleaned guest rooms.'}],progress:{document_status:'not_started',ats_complete:false,application_complete:false,interview_complete:false,resources_explored:false}}}/>;
}
