import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {DEMO_OPPORTUNITY_ID} from '../app/opportunities/demo';

test('fictional listing is unmistakable and has no application action',async({page})=>{
 await page.goto('/opportunities?demo=1');
 await expect(page.getByRole('heading',{name:'Explore a sample opportunity.'})).toBeVisible();
 await expect(page.getByText('Demo opportunity — fictional, not open for applications')).toBeVisible();
 await expect(page.getByRole('heading',{name:'Room Attendant — Demo Only'})).toBeVisible();
 await page.getByRole('link',{name:'View demo details'}).click();
 await expect(page).toHaveURL(new RegExp(`/opportunities/${DEMO_OPPORTUNITY_ID}\\?demo=1$`),{timeout:15000});
 await expect(page.getByRole('heading',{name:'Can I apply?'})).toBeVisible();
 await expect(page.getByText('This example has no real employer, application, or hiring decision.')).toBeVisible();
 await expect(page.getByRole('link',{name:/Open application/})).toHaveCount(0);
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
});

test('demo content is translated and remains navigable',async({page})=>{
 await page.goto('/opportunities?demo=1');
 await page.getByRole('button',{name:'Español'}).click();
 await expect(page.getByRole('heading',{name:'Explora una oportunidad de ejemplo.'})).toBeVisible();
 await page.getByRole('link',{name:'Ver detalles de la demostración'}).click();
 await expect(page.getByRole('heading',{name:'¿Puedo solicitarlo?'})).toBeVisible();
 await expect(page.getByText('Este ejemplo no tiene empleador, solicitud ni decisión de contratación reales.')).toBeVisible();
});

test('withdrawn and expired demo variants disappear from browse and detail',async({page})=>{
 for(const state of ['withdrawn','expired']){
  await page.goto(`/opportunities?demo=${state}`);
  await expect(page.getByRole('heading',{name:'No openings to show yet.'})).toBeVisible();
  await expect(page.getByRole('link',{name:'View demo details'})).toHaveCount(0);
  const response=await page.goto(`/opportunities/${DEMO_OPPORTUNITY_ID}?demo=${state}`);
  expect(response?.status()).toBe(404);
 }
});
