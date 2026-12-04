import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('entry keeps the story but blocks contact details from the provider',async({page})=>{
 let posts=0;await page.route('**/api/discover-skills',route=>{if(route.request().method()==='POST')posts++;return route.fulfill({json:{available:true}});});
 await page.goto('/resume/experience');
 await page.getByLabel('Tell us a little about your experience').fill('I cleaned rooms. Contact private@example.test.');
 const build=page.getByRole('button',{name:'Discover My Skills'});
 await expect(build).toHaveAccessibleDescription(/Claude/);
 await expect(build).toBeDisabled();await expect(page.getByText('Remove email addresses and phone numbers from your story before using AI.')).toBeVisible();expect(posts).toBe(0);
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
});
