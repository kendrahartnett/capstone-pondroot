import {z} from 'zod';
const date=z.iso.date().nullable();
export const applicationInput=z.strictObject({
 id:z.uuid().optional(),revision:z.number().int().positive().optional(),
 title:z.string().trim().min(1).max(160),company:z.string().trim().min(1).max(160),
 url:z.union([z.literal(''),z.url().max(2048).refine(value=>{const url=new URL(value);return ['http:','https:'].includes(url.protocol)&&!url.username&&!url.password;})]),
 applied_on:date,status:z.enum(['interested','applied','interview','follow_up','offer','closed']),
 notes:z.string().trim().max(1500),follow_up_on:date,resume_id:z.uuid().nullable(),opportunity_id:z.uuid().nullable(),
});
