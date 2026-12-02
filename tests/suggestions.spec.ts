import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('entry keeps the story but blocks contact details from the provider',async({page})=>{
 let posts=0;await page.route('**/api/discover-skills',route=>{if(route.request().method()==='POST')posts++;return route.fulfill({json:{available:true}});});
 await page.goto('/resume/experience');
 await page.getByLabel('Something I did').fill('I cleaned rooms. Contact private@example.test.');
 await page.getByRole('button',{name:'Add to my story'}).click();
 const build=page.getByRole('button',{name:'Build my résumé with AI'});
 await expect(build).toHaveAccessibleDescription(/Claude/);
 await build.click();await expect(page).toHaveURL(/\/resume\/edit$/);await expect(page.getByText('Remove email addresses and phone numbers before using AI.')).toBeVisible();expect(posts).toBe(0);
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
});
