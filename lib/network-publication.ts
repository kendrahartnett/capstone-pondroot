import {z} from 'zod';

// Publishing is separate from confirming a private opening. No candidate data.
export const publicationDecision=z.strictObject({
 opportunityId:z.uuid(),
 decision:z.enum(['published','withdrawn']),
 applicationUrl:z.union([z.literal(''),z.url({protocol:/^https$/}).max(1000)]),
 confirmed:z.literal(true),
 reason:z.string().trim().min(5).max(300),
});
