// Deterministic text overlap, never a qualification verdict or inferred skill.
export function normalizeOpportunityText(value:string){return value.normalize('NFKC').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();}
export function opportunityAlignment(skills:{name:string;explanation?:string}[],opening:{duties:string;requirements:string;location:string},location=''){
 const job=` ${normalizeOpportunityText(opening.duties+' '+opening.requirements)} `;
 const seen=new Set<string>();
 const supported=skills.filter(skill=>{const key=normalizeOpportunityText(skill.name);if(!key||seen.has(key)||!job.includes(` ${key} `))return false;seen.add(key);return true;}).slice(0,8);
 const place=normalizeOpportunityText(location);
 return {supported,locationMentioned:!!place&&normalizeOpportunityText(opening.location)===place};
}
