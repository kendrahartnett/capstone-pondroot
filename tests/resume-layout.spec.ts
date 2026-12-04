import {test,expect} from '@playwright/test';

test('AI draft approval follows the preview',async({page})=>{
 await page.route('**/api/discover-skills',route=>{
  if(route.request().method()==='GET')return route.fulfill({json:{available:true}});
  const {selectedFacts}=route.request().postDataJSON();
  return route.fulfill({json:{summary:{text:'Reliable worker with room cleaning experience.',sourceFactIds:[selectedFacts[0].factId]},skills:[],experiences:[],education:[],training:[],unresolvedIssues:[]}});
 });
 await page.goto('/resume/experience');
 await page.getByLabel('Tell us a little about your experience').fill('I cleaned rooms.');
 await page.getByRole('button',{name:'Discover My Skills',exact:true}).click();await page.getByRole('button',{name:'Build My Résumé with AI',exact:true}).click();await page.getByRole('button',{name:'Review my résumé'}).click();await page.getByRole('button',{name:'Continue to Review'}).click();await expect(page).toHaveURL(/\/resume\/preview$/,{timeout:15000});
 const paper=page.locator('.review-paper');await expect(paper).toContainText('room cleaning experience');
 const action=page.locator('.review-approval');const paperBox=await paper.boundingBox();const actionBox=await action.boundingBox();expect(actionBox!.y).toBeGreaterThanOrEqual(paperBox!.y+paperBox!.height-2);
});
