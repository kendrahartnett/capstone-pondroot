import {getInventory} from './data';
import {OpportunityView} from './view';
export const dynamic='force-dynamic';
export default async function Opportunities(){return <OpportunityView inventory={await getInventory()}/>;}
