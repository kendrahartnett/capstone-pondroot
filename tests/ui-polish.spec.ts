import {expect,test} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('language toggle, account entry and help card remain usable',async({page})=>{
 await page.goto('/');
 const toggle=page.getByRole('button',{name:'Español'});
 await expect(toggle).toBeVisible();await toggle.focus();
 await expect(page.getByRole('tooltip',{name:'Cambiar a Español'})).toBeVisible();
 await toggle.press('Enter');await expect(page.locator('html')).toHaveAttribute('lang','es');
 await expect(page.getByRole('button',{name:'English'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Prepararse para trabajar'})).toBeVisible();
 await expect(page.locator('.header-actions > :first-child')).toHaveClass(/language-switch/);
 await page.getByRole('link',{name:'Iniciar sesión'}).click();
 await expect(page.getByRole('heading',{name:'Las cuentas estarán disponibles pronto.'})).toBeVisible();
 await expect(page.getByRole('link',{name:'Continuar sin cuenta'})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
});

test('start page and separate support app placeholder stay clearly labeled',async({page})=>{
 await page.goto('/resume/start');
 await expect(page.getByText('Your experience is the first step')).toBeVisible();
 await expect(page.getByText('You already have skills.')).toBeVisible();
 await expect(page.locator('.skills-intro')).toHaveCSS('background-image',/rooted-network-mural\.png/);
 await expect(page.locator('.skills-intro')).toContainText('You decide what belongs in your résumé.');
 await expect(page.locator('.skills-intro').getByRole('link',{name:'Tell me about yourself'})).toBeVisible();
 await expect(page.locator('.skills-intro').getByRole('link',{name:'Write it myself'})).toBeVisible();
 await page.goto('/learn');
 const card=page.locator('.caseworker-card');
 await expect(card.getByRole('heading',{name:'Virtual Caseworker'})).toBeVisible();
 await expect(card.getByText('Need more help? Find more support here.')).toBeVisible();
 await expect(card.getByText('Link coming soon')).toBeVisible();
 await expect(card.locator('a')).toHaveCount(0);
 await expect(card).toContainText('Pondroot does not send your résumé or account information');
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);
});

test('animated CTA keeps its label readable on hover and focus',async({page})=>{
 await page.goto('/');const action=page.getByRole('link',{name:'Start your journey here'});
 await expect(action.locator('svg')).toHaveCount(2);
 await expect(action).toHaveCSS('border-radius','100px');
 await action.hover();await expect(action).toHaveCSS('color','rgb(0, 13, 8)');
 await expect(action).toHaveCSS('border-radius','12px');
 const arrow=await action.locator('.arr-2').boundingBox(),label=await action.locator('.text').boundingBox();
 expect(arrow&&label&&arrow.x+arrow.width<label.x).toBeTruthy();
 await action.focus();await expect(action).toHaveCSS('color','rgb(0, 13, 8)');
 await expect(action).toHaveAttribute('href','/resume/start');
});

test('document readiness checkbox remains optional and keyboard accessible',async({page})=>{
 await page.goto('/documents');const ready=page.getByRole('checkbox',{name:/I have the documents I need for work/});
 await ready.focus();await ready.press('Space');await expect(ready).toBeChecked();
 await expect(page.getByText("Nice work! You're making progress!")).toBeVisible();
 await ready.press('Space');await expect(ready).not.toBeChecked();
 await expect(page.getByRole('link',{name:'Continue my résumé'})).toBeVisible();
});
