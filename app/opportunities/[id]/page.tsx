import Link from 'next/link';
import {notFound} from 'next/navigation';
import {getInventory} from '../data';
import {OpportunityDetail} from './view';
export const dynamic='force-dynamic';
export default async function OpportunityPage({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{demo?:string}>}){
 const {id}=await params;
 const {demo}=await searchParams;
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))notFound();
 const inventory=await getInventory(demo);
 if(inventory.state==='unavailable')return <main id="main" className="tool-page"><h1>Opportunities are unavailable right now.</h1><Link href="/opportunities">Back to Rooted Network</Link></main>;
 const item=inventory.items.find(opportunity=>opportunity.id===id);
 if(!item)notFound();
 return <OpportunityDetail item={item}/>;
}
