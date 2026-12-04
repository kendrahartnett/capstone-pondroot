import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Rooted Network shows an honest empty state and useful routes',async({page})=>{
 await page.goto('/');await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Rooted Network'}).click();
 await expect(page).toHaveURL(/\/opportunities$/);
 // Public meeting demos are enabled; explicitly withdraw fixtures to exercise the empty state.
 await page.goto('/opportunities?demo=withdrawn');
 await expect(page.getByRole('heading',{name:'No openings to show yet.'})).toBeVisible();
 await expect(page.getByRole('link',{name:'Build my résumé'})).toHaveAttribute('href','/resume/start');
 expect(await page.getByRole('link',{name:'View opening'}).count()).toBe(0);
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
});

test('Spanish empty state and keyboard navigation',async({page})=>{
 await page.goto('/opportunities?demo=withdrawn');await page.getByRole('button',{name:'Español'}).click();
 await expect(page.getByRole('heading',{name:'Aún no hay puestos para mostrar.'})).toBeVisible();
 await page.getByRole('link',{name:'Crear mi currículum'}).focus();
 await expect(page.getByRole('link',{name:'Crear mi currículum'})).toBeFocused();
});

test('unlisted detail is unavailable',async({page})=>{
 const response=await page.goto('/opportunities/00000000-0000-0000-0000-000000000000');
 expect(response?.status()).toBe(404);
});
