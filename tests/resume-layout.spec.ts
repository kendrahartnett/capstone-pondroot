import {test,expect} from '@playwright/test';

test('AI draft approval follows the preview',async({page})=>{
 await page.route('**/api/discover-skills',route=>{
  if(route.request().method()==='GET')return route.fulfill({json:{available:true}});
  const {selectedFacts}=route.request().postDataJSON();
  return route.fulfill({json:{summary:{text:'Reliable worker with room cleaning experience.',sourceFactIds:[selectedFacts[0].factId]},skills:[],experiences:[],education:[],training:[],unresolvedIssues:[]}});
 });
 await page.goto('/resume/experience');
 await page.getByLabel('Tell us a little about your experience').fill('I cleaned rooms.');
 await page.getByRole('button',{name:'Use my words in my résumé'}).click();
 const paper=page.locator('.complete-draft .resume-paper');
 await expect(paper).toContainText('room cleaning experience',{timeout:15000});
 const action=page.locator('.complete-draft .discovery-actions');
 const paperBox=await paper.boundingBox();const actionBox=await action.boundingBox();
 expect(actionBox!.y).toBeGreaterThanOrEqual(paperBox!.y+paperBox!.height-2);
});
