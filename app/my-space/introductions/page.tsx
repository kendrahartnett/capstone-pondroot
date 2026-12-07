import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {candidateSession} from '../../../lib/candidate-session';
import {introductionsEnabled} from '../../../lib/introduction-store';
import Introductions from './saved';
export const dynamic='force-dynamic';
export default async function Page({searchParams}:{searchParams:Promise<{opportunity?:string}>}){
 const session=await candidateSession(await headers());if(!session?.user)redirect('/account');
 const {opportunity}=await searchParams;
 return <Introductions enabled={introductionsEnabled()} opportunity={opportunity??''}/>;
}
