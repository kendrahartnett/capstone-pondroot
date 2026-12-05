import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {candidateSession} from '../../../lib/candidate-session';
import EmploymentProfileEditor from './profile-editor';
import '../my-space.css';
import './profile.css';
export const dynamic='force-dynamic';
export default async function Page(){
 const session=await candidateSession(await headers());if(!session?.user)redirect('/account');
 return <EmploymentProfileEditor enabled={process.env.PONDROOT_EMPLOYMENT_PROFILE_ENABLED==='true'}/>;
}
