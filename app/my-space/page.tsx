import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {candidateSession} from '../../lib/candidate-session';
import {getInventory} from '../opportunities/data';
import MySpace from './my-space';
import './my-space.css';

export const dynamic='force-dynamic';
export default async function Page(){

 const session=await candidateSession(await headers());
 if(!session?.user)redirect('/account');
 const inventory=await getInventory();
 return <MySpace introductionsEnabled={process.env.PONDROOT_INTRODUCTIONS_ENABLED==='true'} employmentProfileEnabled={process.env.PONDROOT_EMPLOYMENT_PROFILE_ENABLED==='true'} name={session.user.name} email={session.user.email} opportunities={inventory.state==='ready'?inventory.items.filter(item=>!item.demo):[]} opportunitiesUnavailable={inventory.state==='unavailable'}/>;
}
