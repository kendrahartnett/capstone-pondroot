'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
export function InquiryDecision({id,status}:{id:string;status:string}){
  const [busy,setBusy]=useState(false);const [error,setError]=useState('');const router=useRouter();
  async function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setError('');const form=new FormData(event.currentTarget);try{const response=await fetch('/api/admin/partnership-inquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,status:form.get('status'),reason:form.get('reason')})});if(!response.ok)throw new Error();router.refresh();}catch{setError('Could not save this decision. Please try again.');}finally{setBusy(false);}}
  if(status==='closed'||status==='declined')return null;
  return <form className="admin-decision" onSubmit={submit}><label>Next status<select name="status" required defaultValue=""><option value="" disabled>Select a status</option><option value="in_review">In review</option><option value="active_discussion">Active discussion</option><option value="declined">Declined</option><option value="closed">Closed</option></select></label><label>Reason for decision<input name="reason" required minLength={5} maxLength={300} /></label>{error&&<p role="alert">{error}</p>}<button disabled={busy} type="submit">{busy?'Saving…':'Save decision'}</button></form>;
}
