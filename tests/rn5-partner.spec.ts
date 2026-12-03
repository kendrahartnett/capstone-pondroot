import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('footer opens the dedicated partnership page and shows exactly seven fields',async({page})=>{
 await page.goto('/');
 await page.getByRole('link',{name:'Partner With Pondroot →'}).click();
 await expect(page).toHaveURL(/\/partner-with-pondroot$/);
 await expect(page.getByRole('heading',{name:/See potential.*Create opportunity/})).toBeVisible();
 await expect(page.getByText('An inquiry starts a conversation; it does not make an organization an approved partner or create a job opening.',{exact:false})).toBeVisible();
 
 await expect(page.locator('.partner-form-section input:visible, .partner-form-section textarea:visible')).toHaveCount(7);
 await expect(page.getByRole('button',{name:'Let’s Connect'})).toBeDisabled();
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);
});

test('partnership page translates, reflows and remains keyboard reachable',async({page})=>{
 await page.goto('/partner-with-pondroot');
 await page.getByRole('button',{name:'Español'}).click();
 await expect(page.getByRole('heading',{name:/Ve el potencial.*Crea oportunidades/})).toBeVisible();
 await expect(page.getByText('Una consulta inicia una conversación; no aprueba a una organización como socia ni crea una vacante.',{exact:false})).toBeVisible();
 await expect(page.getByRole('link',{name:'Colabora con Pondroot →'})).toBeVisible();
 const hasOverflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);
 expect(hasOverflow).toBe(false);
 await page.getByLabel('Nombre de la organización').focus();
 await expect(page.getByLabel('Nombre de la organización')).toBeFocused();
});

test('public intake refuses submissions while development intake is disabled',async({request,baseURL})=>{
 const result=await request.post('/api/partner-inquiries',{headers:{Origin:baseURL!},data:{organizationName:'Example Organization',contactName:'Alex Example',workEmail:'alex@example.org',website:'',contactRole:'Director',partnershipInterest:'Workforce support',message:'We are interested in learning more.'}});
 expect(result.status()).toBe(503);
 expect(await result.json()).toEqual({error:'Inquiries are not open yet.'});
});

test('signed-out direct admin routes and mutation cannot reveal records',async({page,request,baseURL})=>{
 for(const route of ['/admin/inquiries/partnership','/admin/inquiries/support','/admin/inquiries/contact','/admin/organizations','/admin/organizations/00000000-0000-0000-0000-000000000000','/admin/opportunities','/admin/reviews','/admin/retention','/admin/activity']){
  await page.goto(route);await expect(page.getByRole('heading',{name:'Administrator access required'})).toBeVisible();
 }
 const result=await request.post('/api/admin/partnership-inquiries',{headers:{Origin:baseURL!},data:{id:'00000000-0000-0000-0000-000000000000',status:'closed',reason:'Test only'}});
 expect(result.status()).toBe(403);
 const action=await request.post('/api/admin/network-actions',{headers:{Origin:baseURL!},data:{action:'decidePartnership',organizationId:'00000000-0000-0000-0000-000000000000',decision:'approved',reason:'Test only'}});
 expect(action.status()).toBe(403);
});
