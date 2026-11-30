import {getInventory} from './data';
import {OpportunityView} from './view';
export const dynamic='force-dynamic';
export default async function Opportunities({searchParams}:{searchParams:Promise<{demo?:string}>}){
 const {demo}=await searchParams;
 return <OpportunityView inventory={await getInventory(demo)}/>;
}
