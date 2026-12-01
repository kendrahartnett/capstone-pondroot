import type {Metadata} from 'next';
import {AboutContent} from './view';
export const metadata:Metadata={title:'About Pondroot',description:'Learn why Pondroot helps people recognize strengths and prepare for employment.'};
export default function Page(){return <AboutContent/>}
