import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {DEMO_OPPORTUNITY_ID} from '../app/opportunities/demo';

test('fictional listing is unmistakable and has no application action',async({page})=>{
 await page.goto('/opportunities?demo=1');
 await expect(page.getByRole('heading',{name:'Your strengths. Your next step.'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Operations Manager',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Industrial Maintenance Technician',exact:true})).toBeVisible();
 await expect(page.getByText('Sample opportunity',{exact:true}).first()).toBeVisible();
 await page.getByRole('button',{name:/View Opportunity/}).first().click();
 const modal=page.locator('dialog[open]');await expect(modal).toBeVisible();await expect(modal.getByRole('button',{name:'Apply now',exact:true})).toBeDisabled();
 await expect(modal.getByRole('heading',{name:'Food Service Team Member'})).toBeVisible();
 await expect(modal).toContainText('Sample listing. Applications are not open.');
 await expect(page.getByRole('link',{name:/Open application/})).toHaveCount(0);
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
});

test('demo content is translated and remains navigable',async({page})=>{
 await page.goto('/opportunities?demo=1');
 await page.getByRole('button',{name:'Español'}).click();
 await expect(page.getByRole('heading',{name:'Tus fortalezas. Tu siguiente paso.'})).toBeVisible();
 await page.getByRole('button',{name:/Ver oportunidad/}).first().click();
 await expect(page.locator('dialog[open]')).toContainText('Puesto de ejemplo. No se aceptan solicitudes.');
 await page.getByRole('button',{name:'Volver a oportunidades'}).click();
 await expect(page.getByRole('dialog')).not.toBeVisible();
});

test('withdrawn and expired demo variants disappear from browse and detail',async({page})=>{
 for(const state of ['withdrawn','expired']){
  await page.goto(`/opportunities?demo=${state}`);
  await expect(page.getByRole('heading',{name:'No openings to show yet.'})).toBeVisible();
  await expect(page.getByRole('button',{name:/View Opportunity/})).toHaveCount(0);
  const response=await page.goto(`/opportunities/${DEMO_OPPORTUNITY_ID}?demo=${state}`);
  expect(response?.status()).toBe(404);
 }
});

 test('demo Interested is visible and never writes an application',async({page})=>{
 let writes=0;await page.route('**/api/candidate/applications',async route=>{if(route.request().method()==='POST')writes++;await route.fulfill({status:401,json:{}});});
 await page.goto('/opportunities?demo=1');
 await page.getByRole('button',{name:'Interested',exact:true}).first().click();
 const modal=page.locator('dialog[open]');await expect(modal.getByRole('heading',{name:'Keep this opportunity'})).toBeVisible();
 await expect(modal.getByRole('link',{name:'Create account to save'})).toHaveAttribute('href','/account?create=1');
 await expect(modal).toContainText('Sample opportunity. Applications are not open.');
 await modal.getByRole('button',{name:'Keep exploring'}).click();
 await expect(page.getByRole('button',{name:'Interested ✓'}).first()).toBeVisible();expect(writes).toBe(0);
 });
