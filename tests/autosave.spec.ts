import {test,expect} from '@playwright/test';
import {AUTOSAVE_KEY,clearGuestAutosave,readGuestAutosave,writeGuestAutosave} from '../app/resume/autosave';
import {emptyDraft} from '../app/resume/model';

test('guest autosave writes, reads, clears, and handles blocked storage',()=>{
 const data=new Map<string,string>();
 const storage={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>{data.set(key,value);},removeItem:(key:string)=>{data.delete(key);}};
 const draft=emptyDraft();draft.contact.displayName='Synthetic Person';draft.sourceFacts=[{id:'synthetic-fact',revision:1,text:'I cleaned rooms.',topic:'experience',origin:'user_entered'}];
 const value={draft,pendingAnswer:'I helped train a coworker.',confirmedSkills:[]};
 expect(writeGuestAutosave(storage,value)).toBe(true);
 expect(readGuestAutosave(storage)).toEqual({...value,draft:{...draft,introduction:undefined}});
 expect(data.has(AUTOSAVE_KEY)).toBe(true);
 expect(clearGuestAutosave(storage)).toBe(true);
 expect(readGuestAutosave(storage)).toBeNull();
 const blocked={getItem:():string=>{throw new Error('blocked');},setItem:():void=>{throw new Error('blocked');},removeItem:():void=>{throw new Error('blocked');}};
 expect(readGuestAutosave(blocked)).toBeNull();expect(writeGuestAutosave(blocked,value)).toBe(false);expect(clearGuestAutosave(blocked)).toBe(false);
});

test('refresh offers restoration and clearing removes the browser copy',async({page})=>{
 await page.goto('/resume/edit');
 await page.getByLabel('Name',{exact:true}).fill('Synthetic Person');
 await expect.poll(()=>page.evaluate(key=>localStorage.getItem(key),AUTOSAVE_KEY)).not.toBeNull();
 await page.reload();
 await expect(page.getByText('We found an unfinished résumé from earlier. Restore it or start over?')).toBeVisible();
 await expect(page.getByLabel('Name',{exact:true})).toHaveValue('');
 await page.getByRole('button',{name:'Restore my work'}).click();
 await expect(page.getByLabel('Name',{exact:true})).toHaveValue('Synthetic Person');
 await page.getByText('Save or open a draft',{exact:true}).click();
 await page.getByRole('button',{name:'Clear this session'}).click();
 await page.getByRole('button',{name:'Clear my work'}).click();
 await expect(page.getByLabel('Name',{exact:true})).toHaveValue('');
 await expect.poll(()=>page.evaluate(key=>localStorage.getItem(key),AUTOSAVE_KEY)).toBeNull();
 await page.reload();
 await expect(page.getByText('We found an unfinished résumé from earlier. Restore it or start over?')).toHaveCount(0);
});

test('editor review action follows the preview on desktop',async({page})=>{
 await page.goto('/resume/edit');
 if((page.viewportSize()?.width??0)<=900)return;
 const preview=await page.locator('.preview-pane').boundingBox();
 const action=await page.locator('.editor-finish').boundingBox();
 expect(preview).not.toBeNull();expect(action).not.toBeNull();
 expect(action!.x).toBeGreaterThanOrEqual(preview!.x-2);
 expect(action!.y).toBeGreaterThanOrEqual(preview!.y+preview!.height-2);
});
