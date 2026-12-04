import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('manual résumé keeps exact facts and has one clear review route',async({page})=>{
 await page.goto('/resume/edit');await page.getByLabel('Name',{exact:true}).fill('Élodie Sample');await page.getByLabel('Email',{exact:true}).fill('elodie@example.test');
 await page.getByRole('button',{name:'Education',exact:true}).click();await page.getByRole('button',{name:'Add education',exact:true}).click();await page.getByLabel('Education or credential',{exact:true}).fill('GED');
 await page.getByRole('button',{name:'Experience',exact:true}).click();await page.getByRole('button',{name:'Add experience',exact:true}).click();await page.getByLabel('Role or work',{exact:true}).fill('Housekeeping');await page.getByRole('button',{name:'Add task',exact:true}).click();await page.getByLabel('Task 1',{exact:true}).fill('Cleaned rooms and changed linens.');
 await page.getByLabel('Start date year').fill('2020');await page.getByLabel('Start date year').press('Tab');
 await expect(page.getByRole('button',{name:'Review my résumé'})).toHaveCount(1);await page.getByRole('button',{name:'Review my résumé'}).click();
 await expect(page).toHaveURL(/\/resume\/preview$/,{timeout:15000});
 const preview=page.locator('.review-paper');await expect(preview).toContainText('Élodie Sample');await expect(preview).toContainText('GED');await expect(preview).toContainText('2020');await expect(preview).not.toContainText('January');await expect(preview).not.toContainText('certified');
 await page.getByRole('link',{name:'Continue to files and next steps'}).click();await expect(page.getByRole('button',{name:'Download PDF'})).toBeVisible();await expect(page.getByRole('button',{name:'Print résumé'})).toBeVisible();await expect(page.getByRole('button',{name:'Prepare PDF'})).toHaveCount(0);
 await page.getByRole('link',{name:'Your Résumé'}).click();await page.locator('.section-tabs').getByRole('button',{name:'Experience'}).click();await expect(page.getByLabel('Role or work',{exact:true})).toHaveValue('Housekeeping');
 await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'What You Need to Get Hired'}).click();await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'My résumé'}).click();await page.getByRole('link',{name:'Write it myself'}).click();await expect(page.getByLabel('Name',{exact:true})).toHaveValue('Élodie Sample');
 await expect.poll(()=>page.evaluate(()=>localStorage.length)).toBeGreaterThan(0);expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('print media contains the résumé text instead of a blank page',async({page})=>{
 await page.goto('/resume/edit');await page.getByLabel('Name',{exact:true}).fill('Synthetic Print Person');await page.getByRole('button',{name:'Introduction',exact:true}).click();await page.getByRole('textbox',{name:'Introduction',exact:true}).fill('Dependable worker with room cleaning experience.');await page.getByRole('button',{name:'Review my résumé'}).click();await page.getByRole('button',{name:'Continue to Review'}).click();await page.getByRole('link',{name:'Continue to files and next steps'}).click();await page.emulateMedia({media:'print'});
 const printable=page.locator('.print-only');await expect(printable).toBeVisible();await expect(printable).toContainText('Synthetic Print Person');await expect(printable).toContainText('Dependable worker with room cleaning experience.');expect(await printable.evaluate(element=>getComputedStyle(element).visibility)).toBe('visible');
});

test('story notes stay out of résumé until chosen',async({page})=>{
 await page.route('**/api/discover-skills',route=>route.fulfill({json:{available:false}}));await page.goto('/resume/experience');await expect(page.getByRole('button',{name:'Discover My Skills'})).toBeDisabled();
 await page.getByLabel('Tell us a little about your experience').fill('Private synthetic task note');await page.getByRole('link',{name:'Write it myself',exact:true}).click();await page.getByRole('link',{name:'Your Experience'}).click();
 await page.getByRole('button',{name:'Edit 1'}).click();await page.getByLabel('Edit example 1').fill('Updated synthetic task note');await page.getByRole('button',{name:'Save change'}).click();
 await page.getByRole('link',{name:'Your Résumé'}).click();await page.getByRole('button',{name:'Review my résumé'}).click();await page.getByRole('button',{name:'Continue to Review'}).click();await expect(page.locator('.review-paper')).not.toContainText('Updated synthetic task note');
});
