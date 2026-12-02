import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {candidateAuth,candidateAuthConfigured,candidateSessionAccepted} from '../../lib/candidate-auth';
import MySpace from './my-space';
import './my-space.css';

export const dynamic='force-dynamic';
export default async function Page(){
 if(!candidateAuthConfigured(process.env))redirect('/account');
 const session=await candidateAuth.api.getSession({headers:await headers()});
 if(!session?.user||!candidateSessionAccepted(session.user.emailVerified,process.env))redirect('/account');
 return <MySpace name={session.user.name} email={session.user.email}/>;
}
