import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('footer opens the dedicated partnership page and shows exactly seven fields',async({page},testInfo)=>{
 await page.goto('/');
 await page.getByRole('link',{name:'Partner With Pondroot →'}).click();
 await expect(page).toHaveURL(/\/partner-with-pondroot$/);
 await expect(page.getByRole('heading',{name:'Partner With Pondroot'})).toBeVisible();
 await expect(page.getByText('Submitting this form does not establish an approved partnership or place an opportunity in the Rooted Network.')).toBeVisible();
 
 await expect(page.locator('.partner-form-section input:visible, .partner-form-section textarea:visible')).toHaveCount(7);
 await expect(page.getByRole('button',{name:'Send inquiry'})).toBeDisabled();
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);
 await page.screenshot({path:testInfo.outputPath('partner-page.png'),fullPage:true});
});

test('partnership page translates, reflows and remains keyboard reachable',async({page})=>{
 await page.goto('/partner-with-pondroot');
 await page.getByRole('button',{name:'Español'}).click();
 await expect(page.getByRole('heading',{name:'Colabora con Pondroot'})).toBeVisible();
 await expect(page.getByText('Enviar este formulario no establece una alianza aprobada ni publica oportunidades en Rooted Network.')).toBeVisible();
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
