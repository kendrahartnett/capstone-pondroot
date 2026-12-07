import {getInventory,withMeetingDemo} from './data';
import {OpportunityView} from './view';
export const dynamic='force-dynamic';
export default async function Opportunities({searchParams}:{searchParams:Promise<{demo?:string}>}){
 const {demo}=await searchParams;
 return <OpportunityView introductionsEnabled={process.env.PONDROOT_INTRODUCTIONS_ENABLED==='true'} inventory={withMeetingDemo(await getInventory(demo))}/>;
}
