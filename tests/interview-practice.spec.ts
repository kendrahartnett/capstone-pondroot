import {test,expect} from '@playwright/test';
test('five interview questions wait for readiness and keep name out of AI requests',async({page})=>{
 await page.route('**/api/transcribe',route=>route.fulfill({json:{available:false}}));
 let calls=0;
 await page.route('**/api/interview-practice',route=>{const body=route.request().postDataJSON();expect(body.question).toBe(calls++);expect(JSON.stringify(body)).not.toContain('Sample Name');return route.fulfill({json:{strength:'You gave a concrete example.',tip:'Add what you did next if you remember.',evidence:'I organized supplies.'}});});
 await page.goto('/learn/interview');await page.getByRole('link',{name:'Let’s practice together'}).count();
 await page.locator('a[href="/learn/interview/practice"]').click();await page.getByLabel('Your chosen name').fill('Sample Name');await page.getByRole('button',{name:'Continue',exact:true}).click();await page.getByRole('button',{name:'Not yet',exact:true}).click();await expect(page.getByText('Question 1 of 5')).toHaveCount(0);await page.getByRole('button',{name:'I’m ready'}).click();
 for(let i=0;i<5;i++){await expect(page.getByText(`Question ${i+1} of 5`,{exact:true})).toBeVisible();await page.getByLabel('Your answer',{exact:true}).fill('I organized supplies.');await page.getByRole('button',{name:'Send answer',exact:true}).click();await expect(page.getByText('You gave a concrete example.',{exact:false})).toBeVisible();await page.getByRole('button',{name:i===4?'Finish practice':'Next question',exact:true}).click();}
 await expect(page.getByRole('heading',{name:'You finished your practice!'})).toBeVisible();expect(calls).toBe(5);await page.getByRole('button',{name:'End and clear / Start again'}).click();await expect(page.getByLabel('Your chosen name')).toHaveValue('');
});
