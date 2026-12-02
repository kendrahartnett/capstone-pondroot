import {test,expect,type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {aiDraftProviderSchema,aiDraftSchema,composeDraft,approveDraft} from '../app/resume/ai-draft';
import {emptyDraft} from '../app/resume/model';
import {serializeDraft,parseDraft} from '../app/resume/draft-file';
import {resumeBlocks} from '../app/resume/export-model';
const summary='Reliable worker with housekeeping experience.';
test('provider schema excludes Anthropic unsupported constraints',()=>{
 const serialized=JSON.stringify(aiDraftProviderSchema);
 for(const keyword of ['minimum','maximum','multipleOf','minLength','maxLength','maxItems'])expect(serialized).not.toContain(`"${keyword}"`);
});
function result(id:string){const w=(text:string)=>({text,sourceFactIds:[id]});return {summary:w(summary),skills:[{...w('Room cleaning'),category:'work' as const,explanation:'You described cleaning rooms.'},{...w('Attention to detail'),category:'power' as const,explanation:'You described careful room and linen work.'}],experiences:[{bullets:[w('Cleaned rooms and changed linens.')]}],education:[],training:[],unresolvedIssues:[]};}
async function story(page:Page){await page.goto('/resume/experience');await page.getByLabel('Something I did').fill('I cleaned rooms and changed linens.');await page.getByRole('button',{name:'Add to my story'}).click();}
async function generate(page:Page){await page.getByRole('button',{name:'Build my résumé with AI'}).click();await expect(page.getByRole('heading',{name:'Your résumé draft'})).toBeVisible();}
async function mock(page:Page){await page.route('**/api/discover-skills',route=>route.fulfill({json:route.request().method()==='GET'?{available:true}:result(route.request().postDataJSON().selectedFacts[0].factId)}));}

test('one complete review replaces individual approvals and edits require one new review',async({page},info)=>{
 await mock(page);await story(page);await generate(page);await expect(page.getByRole('checkbox')).toHaveCount(2);await expect(page.locator('.complete-draft .resume-paper')).toContainText(summary);await expect(page.getByRole('heading',{name:'Your résumé draft'})).toBeFocused();
 await expect(page.getByRole('heading',{name:'Your Power Skills'})).toBeVisible();await expect(page.getByRole('heading',{name:'Your Work Skills'})).toBeVisible();await expect(page.getByText('You described cleaning rooms.')).toBeVisible();
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.screenshot({path:info.outputPath('complete-resume-review.png'),fullPage:true});
 await page.getByRole('checkbox',{name:'Room cleaning'}).check();await page.getByRole('button',{name:'Looks right — Continue'}).click();await expect(page.getByRole('button',{name:'Download PDF',exact:true})).toBeEnabled();await expect(page.getByRole('button',{name:'Looks right — Continue'})).toHaveCount(0);
 await page.getByRole('link',{name:'Edit résumé',exact:true}).click();await page.getByRole('button',{name:'Skills',exact:true}).click();await page.getByRole('textbox',{name:'Skill 1',exact:true}).fill('Cleaning rooms');await expect(page.getByRole('button',{name:'Use this wording'})).toHaveCount(0);await page.getByRole('link',{name:'Review my résumé'}).click();await expect(page.locator('.preview-pane > .resume-paper')).toContainText('Cleaning rooms');await expect(page.getByRole('button',{name:'Download PDF',exact:true})).toBeDisabled();await expect(page.getByRole('button',{name:'Print résumé',exact:true})).toBeDisabled();await page.getByRole('button',{name:'Looks right — Continue'}).click();await expect(page.getByRole('button',{name:'Print résumé',exact:true})).toBeEnabled();
});

test('existing manual content is preserved and contact is not sent',async({page})=>{
 const sent:unknown[]=[];await page.route('**/api/discover-skills',route=>{if(route.request().method()==='GET')return route.fulfill({json:{available:true}});const body=route.request().postDataJSON();sent.push(body);return route.fulfill({json:result(body.selectedFacts[0].factId)});});
 await page.goto('/resume/edit');await page.getByLabel('Name',{exact:true}).fill('Synthetic Person');await page.getByLabel('Email',{exact:true}).fill('private@example.test');await page.getByRole('button',{name:'Introduction',exact:true}).click();await page.getByRole('textbox',{name:'Introduction',exact:true}).fill('My own introduction.');await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'My résumé'}).click();await page.getByRole('link',{name:'Tell me about yourself'}).click();await page.getByLabel('Something I did').fill('I cleaned rooms.');await page.getByRole('button',{name:'Add to my story'}).click();await generate(page);
 expect(sent).toHaveLength(1);expect(JSON.stringify(sent)).not.toContain('private@example.test');expect(JSON.stringify(sent)).not.toContain('My own introduction');await expect(page.locator('.complete-draft .resume-paper')).toContainText('My own introduction.');await expect(page.locator('.complete-draft .resume-paper')).toContainText('Synthetic Person');await page.getByRole('button',{name:'Edit my résumé',exact:true}).click();await page.getByRole('link',{name:'Review my résumé'}).click();await expect(page.getByRole('button',{name:'Download PDF',exact:true})).toBeDisabled();
});

test('failed regeneration preserves the draft and source details',async({page})=>{
 let posts=0;await page.route('**/api/discover-skills',route=>{if(route.request().method()==='GET')return route.fulfill({json:{available:true}});return ++posts===1?route.fulfill({json:result(route.request().postDataJSON().selectedFacts[0].factId)}):route.fulfill({status:503,json:{error:'Unavailable'}});});await story(page);await generate(page);await page.getByText('What this draft is based on').click();await expect(page.locator('.complete-draft details')).toContainText('I cleaned rooms and changed linens.');await page.getByRole('button',{name:'Try different wording'}).click();await expect(page.locator('main [role=alert]')).toContainText('could not make a complete draft');await expect(page.locator('.complete-draft .resume-paper')).toContainText(summary);await page.getByRole('button',{name:'Looks right — Continue'}).click();await expect(page.getByRole('button',{name:'Print résumé',exact:true})).toBeEnabled();
});

test('source edits invalidate a pending complete draft',async({page})=>{await mock(page);await story(page);await generate(page);await page.getByRole('button',{name:'Edit 1',exact:true}).click();await page.getByLabel('Edit example 1').fill('I changed linens.');await page.getByRole('button',{name:'Save change'}).click();await expect(page.getByRole('button',{name:'Looks right — Continue'})).toBeDisabled();});

test('unknown source rejects the whole response',async({page})=>{await page.route('**/api/discover-skills',route=>route.fulfill({json:route.request().method()==='GET'?{available:true}:result('unknown')}));await story(page);await page.getByRole('button',{name:'Build my résumé with AI'}).click();await expect(page.locator('main [role=alert]')).toContainText('could not make a complete draft');await expect(page.getByRole('heading',{name:'Your résumé draft'})).toHaveCount(0);});

test('imported AI content requires one whole review rather than item approval',()=>{
 const base=emptyDraft();base.sourceFacts=[{id:'fact',revision:1,text:'I cleaned rooms.',topic:'experience',origin:'user_entered'}];const pending=composeDraft(base,aiDraftSchema.parse(result('fact')));expect(resumeBlocks(pending).some(b=>b.text===summary)).toBe(false);expect(resumeBlocks(pending,false,true).some(b=>b.text===summary)).toBe(true);const approved=approveDraft(pending);const imported=parseDraft(serializeDraft(approved));expect(imported.introduction?.review.state).toBe('needs_review');expect(resumeBlocks(imported).some(b=>b.text===summary)).toBe(false);expect(resumeBlocks(approveDraft(imported)).some(b=>b.text===summary)).toBe(true);
});

test('introduction rewriting shows a whole draft before approval',async({page})=>{
 await page.route('**/api/discover-skills',route=>{if(route.request().method()==='GET')return route.fulfill({json:{available:true}});const body=route.request().postDataJSON();return route.fulfill({json:{summary:{text:'Experience cleaning rooms.',sourceFactIds:[body.selectedFacts[0].factId]},skills:[],experiences:[],education:[],training:[],unresolvedIssues:[]}});});await page.goto('/resume/edit');await page.getByRole('button',{name:'Introduction',exact:true}).click();await expect(page.getByText('Your introduction is a short 2–3 sentence summary')).toBeVisible();await page.getByRole('textbox',{name:'Introduction',exact:true}).fill('I cleaned rooms.');await page.getByRole('button',{name:'Polish my introduction with AI'}).click();await expect(page.getByRole('textbox',{name:'Introduction',exact:true})).toHaveValue('I cleaned rooms.');await page.getByRole('button',{name:'Looks right — Continue'}).click();await expect(page.locator('.preview-pane > .resume-paper')).toContainText('Experience cleaning rooms.');
});

test('Spanish draft and review use the requested language',async({page})=>{
 await page.route('**/api/discover-skills',route=>{if(route.request().method()==='GET')return route.fulfill({json:{available:true}});const body=route.request().postDataJSON();expect(body.language).toBe('es');return route.fulfill({json:{summary:{text:'Persona confiable con experiencia en limpieza.',sourceFactIds:[body.selectedFacts[0].factId]},skills:[],experiences:[],education:[],training:[],unresolvedIssues:[]}});});
 await page.goto('/resume/experience');await page.getByRole('button',{name:'Español',exact:true}).click();await page.getByLabel('Algo que hice').fill('Limpié habitaciones y cambié las sábanas.');await page.getByRole('button',{name:'Agregar a mi historia'}).click();await page.getByRole('button',{name:'Crear mi currículum con IA'}).click();await expect(page.getByRole('heading',{name:'Tu borrador de currículum'})).toBeVisible();await page.getByRole('button',{name:'Está bien — Continuar'}).click();await expect(page.getByRole('button',{name:'Descargar PDF',exact:true})).toBeEnabled();
});

test('late AI response cannot replace work after navigation',async({page})=>{
 let release!:()=>void;const held=new Promise<void>(resolve=>{release=resolve;});let posted!:()=>void;const started=new Promise<void>(resolve=>{posted=resolve;});
 await page.route('**/api/discover-skills',async route=>{if(route.request().method()==='GET')return route.fulfill({json:{available:true}});const id=route.request().postDataJSON().selectedFacts[0].factId;posted();await held;await route.fulfill({json:result(id)});});
 await story(page);await page.getByRole('button',{name:'Build my résumé with AI'}).click();await started;await page.getByRole('link',{name:'Continue to my résumé'}).click();release();await page.getByRole('button',{name:'Introduction',exact:true}).click();await expect(page.getByRole('textbox',{name:'Introduction',exact:true})).toHaveValue('');
});
