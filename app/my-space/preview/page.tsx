import {notFound} from 'next/navigation';
import MySpace from '../my-space';
import {emptyDraft,authored} from '../../resume/model';
import {serializeDraft} from '../../resume/draft-file';
import '../my-space.css';
export const dynamic='force-dynamic';
export default function Preview(){
 if(process.env.NODE_ENV!=='development')notFound();
 const draft=emptyDraft();draft.contact.displayName='Demo Candidate';draft.introduction=authored('Dependable worker with experience cleaning guest rooms.');draft.skills=[authored('Room cleaning')];
 return <MySpace name="Demo Candidate" email="demo@example.test" previewWork={{
 resumes:[{id:'00000000-0000-4000-8000-000000000001',title:'Hospitality résumé',draft:serializeDraft(draft),revision:1,updated_at:'2026-12-04T12:00:00Z'}],
 skills:[{id:'00000000-0000-4000-8000-000000000002',name:'Teamwork',category:'power',explanation:'Helped teammates finish room preparation.'},{id:'00000000-0000-4000-8000-000000000003',name:'Room cleaning',category:'work',explanation:'Cleaned guest rooms and changed linens.'}],
 progress:{document_status:'gathering',ats_complete:false,application_complete:false,interview_complete:false,resources_explored:false}
 }}/>;
}
