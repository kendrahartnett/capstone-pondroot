import {Editor} from '../workspace';
export const metadata={title:'Write your résumé'};
export default async function Page({searchParams}:{searchParams:Promise<{draft?:string}>}){
 const params=await searchParams;
 return <Editor draftFirst={params.draft==='ready'}/>;
}
