'use client';
import {useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';

export function PublicationForm({id}:{id:string}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');const router=useRouter();
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy)return;const form=event.currentTarget;const data=new FormData(form);setBusy(true);setMessage('');
  try{const response=await fetch('/api/admin/publication',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({opportunityId:id,decision:data.get('decision'),applicationUrl:data.get('url'),reason:data.get('reason'),confirmed:data.get('confirmed')==='on'})});if(!response.ok)throw new Error();setMessage('Publication decision saved. Public visibility also depends on current reviews and the public inventory switch.');form.reset();router.refresh();}catch{setMessage('Not saved. Check the employer, opening and publication setup, then try again.');}finally{setBusy(false);}
 }
 return <details className="admin-action"><summary>Publish or remove this opening</summary><p>Review the candidate-facing details below first. Confirm the employer, authorized contact, current opening and privacy expectations. No candidate information is shared by publishing.</p><form onSubmit={submit}><label>Decision<select name="decision" required defaultValue=""><option value="" disabled>Choose one</option><option value="published">Publish reviewed opening</option><option value="withdrawn">Remove from public view</option></select></label><label>Official HTTPS application link (optional)<input type="url" name="url" maxLength={1000}/></label><label>Reason<textarea name="reason" required minLength={5} maxLength={300}/></label><label><input type="checkbox" name="confirmed" required/>I reviewed these details and the employer’s privacy expectations.</label><button type="submit" disabled={busy}>{busy?'Saving…':'Save publication decision'}</button>{message&&<p role="status">{message}</p>}</form></details>;
}
