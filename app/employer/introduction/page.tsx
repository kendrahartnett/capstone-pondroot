import {headers} from 'next/headers';
import {EmployerIntroduction} from './view';
export const dynamic='force-dynamic';
export default async function Page(){await headers();return <EmployerIntroduction enabled={process.env.PONDROOT_INTRODUCTIONS_ENABLED==='true'&&process.env.PONDROOT_EMPLOYER_ACCESS_ENABLED==='true'}/>;}
