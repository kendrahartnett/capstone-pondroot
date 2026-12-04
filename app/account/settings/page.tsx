import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {candidateSession} from '../../../lib/candidate-session';
import Settings from './settings';

export const dynamic='force-dynamic';
export default async function Page(){const session=await candidateSession(await headers());if(!session?.user)redirect('/account');return <Settings name={session.user.name} email={session.user.email}/>;}
