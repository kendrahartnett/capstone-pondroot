import { expect, test } from '@playwright/test';
import { candidateAuthConfigured, candidateSessionAccepted } from '../lib/candidate-auth';

test('production candidate auth needs its own database and mail configuration', () => {
  const base = { NODE_ENV: 'production', CANDIDATE_AUTH_ENABLED: 'true', BETTER_AUTH_SECRET: 'a'.repeat(32), BETTER_AUTH_URL: 'https://capstone-pondroot.vercel.app' } as NodeJS.ProcessEnv;
  expect(candidateAuthConfigured(base)).toBe(false);
  expect(candidateAuthConfigured({ ...base, CANDIDATE_DATABASE_URL: 'postgresql://example.test/pondroot', CANDIDATE_RESEND_API_KEY: 'test', CANDIDATE_FROM_EMAIL: 'test@example.test' })).toBe(true);
  expect(candidateSessionAccepted(false, base)).toBe(false);
});

test('saved-work API denies guests and cross-origin mutations', async ({ request }) => {
  expect((await request.get('/api/candidate/work')).status()).toBe(401);
  expect((await request.post('/api/candidate/work',{headers:{Origin:'https://outside.example','Content-Type':'application/json'},data:{kind:'progress',documentStatus:'ready',atsComplete:false,applicationComplete:false,interviewComplete:false,resourcesExplored:false}})).status()).toBe(403);
});

test('candidate chooses to save guest work; another account cannot read or alter it', async ({ page, browser }) => {
  test.setTimeout(60_000);
  test.skip(process.env.PONDROOT_CANDIDATE_TESTS !== '1', 'Requires the isolated candidate integration database.');
  const email = `synthetic-${crypto.randomUUID()}@example.test`;
  const password = `Local test password ${crypto.randomUUID()}`;
  await page.goto('/resume/edit');
  await page.getByLabel('Name',{exact:true}).fill('Synthetic Candidate');
  await page.getByRole('button',{name:'Introduction',exact:true}).click();
  await page.getByRole('textbox',{name:'Introduction',exact:true}).fill('I cleaned guest rooms and helped new teammates learn the routine.');
  await page.getByRole('link',{name:'Create Account'}).click();
  await page.getByLabel('Name',{exact:true}).fill('Synthetic Candidate');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button',{name:'Create account'}).click();
  await expect(page).toHaveURL(/\/my-space/);
  await expect(page.getByRole('heading',{name:'Welcome back!'})).toBeVisible();
  await expect(page.getByText('0 of 5 milestones completed')).toBeVisible();
  await page.getByLabel('Name this résumé').fill('Synthetic first résumé');
  await page.getByRole('button',{name:'Save current résumé online'}).click();
  await expect(page.getByText('1 of 5 milestones completed')).toBeVisible();
  await page.getByLabel('My current status').selectOption('gathering');
  await expect(page.getByText('2 of 5 milestones completed')).toBeVisible();
  await page.getByLabel('ATS',{exact:true}).check();
  await expect(page.getByText('3 of 5 milestones completed')).toBeVisible();
  await page.getByLabel('I explored job resources').check();
  await expect(page.getByText('4 of 5 milestones completed')).toBeVisible();
  const skillSave = await page.evaluate(async () => {
    const body={kind:'skills',skills:[
      {name:'Time management',category:'power',explanation:'Completed rooms before guests arrived.',confirmed:true},
      {name:'Cleaning and sanitation',category:'work',explanation:'Cleaned guest rooms.',confirmed:true},
    ]};
    const first=await fetch('/api/candidate/work',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const repeat=await fetch('/api/candidate/work',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    return {first:first.status,repeat:repeat.status,repeatSaved:(await repeat.json()).saved};
  });
  expect(skillSave).toEqual({first:201,repeat:200,repeatSaved:0});
  await page.reload();
  await expect(page.getByText('5 of 5 milestones completed')).toBeVisible();
  await expect(page.getByRole('heading',{name:'Power Skills'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Work Skills'})).toBeVisible();
  await expect(page.getByText('Completed rooms before guests arrived.')).toBeVisible();
  await page.locator('.space-skill-group[data-kind="power"]').getByRole('button',{name:'Use in résumé'}).click();
  await page.locator('.space-skill-group[data-kind="power"]').getByRole('button',{name:'Use in résumé'}).click();
  await expect(page.getByText('This skill is already in your résumé.')).toBeVisible();
  await expect(page.getByText('Synthetic first résumé')).toBeVisible();
  await page.screenshot({path:'test-results/candidate-dashboard.png',fullPage:true});
  const saved = await page.evaluate(async () => (await (await fetch('/api/candidate/work')).json()).resumes[0] as {id:string;draft:string;title:string;revision:number});
  const versions = await page.evaluate(async item => {
    const body={kind:'resume',id:item.id,revision:item.revision,title:item.title,draft:item.draft};
    const first=await fetch('/api/candidate/work',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const stale=await fetch('/api/candidate/work',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    return {first:first.status,stale:stale.status};
  },saved);
  expect(versions).toEqual({first:200,stale:409});
  const other = await browser.newPage();
  const otherPassword = `Local test password ${crypto.randomUUID()}`;
  await other.goto('/account?create=1');
  await other.getByLabel('Name',{exact:true}).fill('Other Synthetic Candidate');
  await other.getByLabel('Email').fill(`other-synthetic-${crypto.randomUUID()}@example.test`);
  await other.getByLabel('Password').fill(otherPassword);
  await other.getByRole('button',{name:'Create account'}).click();
  await expect(other).toHaveURL(/\/my-space/);
  const isolation = await other.evaluate(async item => {
    const get = await fetch('/api/candidate/work');
    const own = await get.json();
    const update = await fetch('/api/candidate/work',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'resume',id:item.id,revision:item.revision,title:'Changed by another account',draft:item.draft})});
    const remove = await fetch(`/api/candidate/work?kind=resume&id=${item.id}`,{method:'DELETE'});
    return {ownTitles:own.resumes.map((resume:{title:string})=>resume.title),update:update.status,remove:remove.status};
  },saved);
  expect(isolation).toEqual({ownTitles:[],update:404,remove:404});
  await other.getByRole('link',{name:'Manage account and privacy'}).click();
  await other.getByLabel('I understand this cannot be undone.').check();
  await other.getByLabel('Enter your password to delete').fill(otherPassword);
  await other.getByRole('button',{name:'Permanently delete my account'}).click();
  await expect(other).toHaveURL(/\/account(?:\?.*)?$/);
  await other.close();
  await page.getByRole('link',{name:'Manage account and privacy'}).click();
  await page.getByRole('button',{name:'Sign out'}).click();
  await expect(page).toHaveURL(/\/account(?:\?.*)?$/);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button',{name:'Sign in',exact:true}).click();
  await expect(page.getByText('Synthetic first résumé')).toBeVisible();
  await page.getByRole('button',{name:'Edit',exact:true}).click();
  await page.getByRole('button',{name:'Introduction',exact:true}).click();
  await expect(page.getByRole('textbox',{name:'Introduction',exact:true})).toHaveValue('I cleaned guest rooms and helped new teammates learn the routine.');
  await page.getByRole('link',{name:'My Pondroot'}).click();
  await page.getByRole('link',{name:'Manage account and privacy'}).click();
  await page.getByLabel('I understand this cannot be undone.').check();
  await page.getByLabel('Enter your password to delete').fill(password);
  await page.getByRole('button',{name:'Permanently delete my account'}).click();
  await expect(page).toHaveURL(/\/account(?:\?.*)?$/);
});
