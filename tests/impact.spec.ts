import {test,expect} from '@playwright/test';
test('optional follow-up failure does not block PDF download',async({page})=>{
 await page.route('**/api/impact',route=>route.fulfill({status:route.request().method()==='GET'?200:503,json:{enabled:true}}));
 await page.goto('/resume/edit');
 await page.getByRole('button',{name:'Education',exact:true}).click();
 await page.getByRole('button',{name:'Add education'}).click();
 await page.getByLabel('Education or credential',{exact:true}).fill('GED');
 await page.getByRole('button',{name:'Review my résumé'}).click();
 await page.getByRole('button',{name:'Looks right — download or print'}).click();
 await page.getByText('Optional email check-in',{exact:true}).click();
 const choice=page.getByRole('checkbox');await expect(choice).not.toBeChecked();
 await page.getByLabel('Email for the check-in').fill('synthetic@example.test');await choice.check();
 const sent=page.waitForRequest(r=>r.url().endsWith('/api/impact')&&r.method()==='POST');
 await page.getByRole('button',{name:'Save my email choice'}).click();
 expect((await sent).postDataJSON()).toEqual({email:'synthetic@example.test',consent:true,version:'impact-v1'});
 await expect(page.getByText('Could not confirm your choice. Try again.')).toBeVisible();
 const downloaded=page.waitForEvent('download');await page.getByRole('button',{name:'Download PDF'}).click();await downloaded;
});
test('impact endpoint rejects cross-origin and extra personal data',async({request,baseURL})=>{
 const foreign=await request.post('/api/impact',{headers:{origin:'https://example.test'},data:{email:'synthetic@example.test',consent:true,version:'impact-v1'}});expect(foreign.status()).toBe(403);
 const extra=await request.post('/api/impact',{headers:{origin:baseURL!},data:{email:'synthetic@example.test',consent:true,version:'impact-v1',resume:'Do not collect'}});expect([400,503]).toContain(extra.status());
});
