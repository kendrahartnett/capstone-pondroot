import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('direct AI action has a disclosure and blocks contact details',async({page})=>{
 await page.goto('/resume/experience');
 await page.getByLabel('Something I did').fill('I cleaned rooms. Contact private@example.test.');
 await page.getByRole('button',{name:'Add to my story'}).click();
 const build=page.getByRole('button',{name:'Build my résumé with AI'});
 await expect(build).toHaveAccessibleDescription(/Claude/);
 await expect(build).toBeDisabled();
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()).violations).toEqual([]);
});
