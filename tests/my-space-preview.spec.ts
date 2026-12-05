import {test,expect} from '@playwright/test';
test('local dashboard organizes saved work and keeps preview applications off the network',async({page})=>{
 let accountWrites=0;await page.route('**/api/candidate/**',route=>{if(route.request().method()!=='GET')accountWrites++;return route.fulfill({status:401,json:{}});});
 await page.goto('/my-space/preview');
 await expect(page.getByRole('heading',{name:'Welcome back, Demo.'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Continue résumé',exact:true})).toBeVisible();
 await expect(page.getByText('3 of 5 milestones completed',{exact:true})).toBeVisible();
 await expect(page.getByText('Your plant grows as you save your progress. Go at your own pace.')).toBeVisible();
 await page.locator('#my-skills > details > summary').click();await page.locator('.strength-tags summary').filter({hasText:/^Teamwork/}).click();await expect(page.getByText('Helped teammates finish room preparation.',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Add Application',exact:true}).click();
 const modal=page.locator('dialog[open]');await modal.getByLabel('Job title',{exact:true}).fill('Synthetic service role');await modal.getByLabel('Company name',{exact:true}).fill('Example organization');
 await modal.getByLabel('Follow-up date (optional)',{exact:true}).fill('2026-12-08');
 await expect(modal.getByText('Unsaved changes',{exact:true})).toBeVisible();
 await modal.getByRole('button',{name:'Save application',exact:true}).click();await expect(modal).not.toBeVisible();
 await expect(page.locator('.application-list')).toContainText('Synthetic service role');await expect(page.locator('.space-up-next')).toContainText('Synthetic service role');
 expect(accountWrites).toBe(0);
 await page.reload();await expect(page.locator('.application-list')).not.toContainText('Synthetic service role');
});
