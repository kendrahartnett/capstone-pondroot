import {notFound} from 'next/navigation';
import IntroductionPreview from '../review';
export const dynamic='force-dynamic';
export default function Page(){
 if(process.env.NODE_ENV!=='development')notFound();
 return <IntroductionPreview/>;
}
