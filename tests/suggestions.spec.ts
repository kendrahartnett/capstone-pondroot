import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('discovery and AI consent remain keyboard accessible on a narrow screen',async({page})=>{
 await page.route('**/api/discover-skills',route=>route.fulfill({json:{available:true}}));
 await page.goto('/resume/experience');
 await page.getByLabel('Something I did').fill('I cleaned rooms and changed linens.');
 await page.getByRole('button',{name:'Add to my story'}).click();
 await page.getByRole('button',{name:'Build my résumé with AI'}).click();
 await expect(page.getByRole('button',{name:'Continue with these words'})).toBeDisabled();
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('checkbox',{name:/Example 1/}).focus();
 await page.keyboard.press('Space');
 await expect(page.getByRole('button',{name:'Continue with these words'})).toBeEnabled();
});

test('disabled AI service never receives story text',async({page})=>{
 const requests:string[]=[];page.on('request',r=>{if(r.url().includes('/api/discover-skills')&&r.method()==='POST')requests.push(r.url());});
 await page.goto('/resume/experience');await page.getByLabel('Something I did').fill('I helped set up a room.');await page.getByRole('button',{name:'Add to my story'}).click();
 await page.getByRole('button',{name:'Build my résumé with AI'}).click();await expect(page.getByRole('button',{name:'Continue with these words'})).toBeDisabled();
 await expect(page.getByText('AI writing is not available yet.')).toBeVisible();await page.getByRole('button',{name:'Cancel'}).click();expect(requests).toHaveLength(0);
});

test('contact information inside a story blocks AI send',async({page})=>{
 let posts=0;await page.route('**/api/discover-skills',route=>{if(route.request().method()==='POST')posts++;return route.fulfill({json:{available:true}});});
 await page.goto('/resume/experience');await page.getByLabel('Something I did').fill('I cleaned rooms. Reach me at private@example.test.');await page.getByRole('button',{name:'Add to my story'}).click();await page.getByRole('button',{name:'Build my résumé with AI'}).click();await page.getByRole('checkbox',{name:/Example 1/}).check();
 await expect(page.getByRole('button',{name:'Continue with these words'})).toBeDisabled();await expect(page.getByText('Remove email addresses and phone numbers',{exact:false})).toBeVisible();expect(posts).toBe(0);
});
