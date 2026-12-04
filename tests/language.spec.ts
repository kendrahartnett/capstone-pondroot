import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Spanish supports story, editor, review, print and download',async({page})=>{
 await page.route('**/api/discover-skills',route=>route.fulfill({json:{available:true}}));
 await page.route('**/api/impact',route=>route.fulfill({json:{enabled:true,privacyEmail:'privacidad@example.test'}}));
 await page.goto('/');await page.getByRole('button',{name:'Español'}).click();await expect(page.locator('html')).toHaveAttribute('lang','es');
 await page.getByRole('navigation',{name:'Navegación principal'}).getByRole('link',{name:'Mi currículum'}).click();await page.waitForURL(/\/resume\/start$/);await expect(page.getByRole('heading',{level:1})).toHaveText('Vamos a crear tu currículum');
 await page.getByRole('link',{name:'Cuéntame sobre ti'}).click();await expect(page).toHaveURL(/\/resume\/experience$/,{timeout:15000});await expect(page.getByRole('heading',{level:1})).toHaveText('Cuéntame sobre ti');
 await page.getByLabel('Cuéntanos un poco sobre tu experiencia').fill('Organicé suministros de limpieza.');await expect(page.getByRole('button',{name:'Descubrir mis habilidades'})).toBeEnabled();
 await Promise.all([page.waitForURL(/\/documents$/),page.getByRole('navigation',{name:'Navegación principal'}).getByRole('link',{name:'Lo que necesitas para empezar a trabajar'}).click()]);await expect(page.getByRole('heading',{level:1})).toHaveText('Entiende tus documentos para trabajar');
 await Promise.all([page.waitForURL(/\/learn$/),page.getByRole('navigation',{name:'Navegación principal'}).getByRole('link',{name:'Prepararse para trabajar'}).click()]);await expect(page.getByRole('heading',{level:1})).toHaveText('Lo que necesitas saber para solicitar empleo en línea');
 await Promise.all([page.waitForURL(/\/resume\/start$/),page.getByRole('navigation',{name:'Navegación principal'}).getByRole('link',{name:'Mi currículum'}).click()]);await page.getByRole('link',{name:'Escribirlo por mi cuenta'}).click();
 await expect(page.getByRole('heading',{level:1})).toHaveText('Crea tu currículum');
 await page.getByLabel('Nombre',{exact:true}).fill('Persona Sintética');await page.getByRole('button',{name:'Experiencia',exact:true}).click();await page.getByRole('button',{name:'Agregar experiencia'}).click();await page.getByLabel('Puesto o trabajo',{exact:true}).fill('Limpieza');
 await page.getByRole('button',{name:'Revisar mi currículum'}).click();await page.getByRole('button',{name:'Continuar a revisión'}).click();await expect(page.getByRole('heading',{level:1})).toHaveText('Tu currículum está tomando forma');await page.getByRole('link',{name:'Continuar a archivos y próximos pasos'}).click();await expect(page.getByRole('button',{name:'Imprimir currículum'})).toBeVisible();
 await page.getByRole('button',{name:'Descargar PDF'}).click();await expect(page.getByRole('heading',{name:'Descarga tu currículum'})).toBeVisible({timeout:30000});await expect(page.getByLabel('Correo electrónico para esta descarga')).toBeFocused();await page.getByRole('button',{name:'Cancelar'}).click();
 expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze()).violations).toEqual([]);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('button',{name:'English'}).click();await expect(page.locator('html')).toHaveAttribute('lang','en');await expect(page.getByRole('heading',{level:1})).toHaveText("You're ready for your next chapter.");
});
