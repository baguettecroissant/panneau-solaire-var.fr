import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const base=process.env.BASE_URL||'http://127.0.0.1:4321';
const widths=[320,375,390,768,1366];
const coreRoutes=[['home','/'],['toulon','/panneau-solaire-toulon/'],['devis','/devis/']];
const extraRoutes=[['installateur','/installateur-solaire-toulon/'],['guide','/guides/prix-panneaux-solaires-var-2026/'],['communes','/communes/']];
fs.mkdirSync('qa-screenshots',{recursive:true});
const browser=await chromium.launch({headless:true});

async function audit(route,width){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[];
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())});
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(base+route[1],{waitUntil:'networkidle'});
  await page.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=700){scrollTo(0,y);await new Promise(resolve=>setTimeout(resolve,20))}});
  await page.evaluate(()=>scrollTo(0,0));
  await page.waitForTimeout(120);
  await page.evaluate(()=>scrollTo(0,0));
  const result=await page.evaluate(()=>({
    overflow:document.documentElement.scrollWidth>innerWidth+1,
    scrollY,
    h1:document.querySelector('h1')?.textContent?.trim(),
    blankImages:[...document.images].filter(image=>image.complete&&image.naturalWidth===0).map(image=>image.src),
    tinyText:[...document.querySelectorAll('main p,main li')].filter(node=>parseFloat(getComputedStyle(node).fontSize)<12).length
  }));
  assert.equal(result.overflow,false,`${route[0]} overflow ${width}`);
  assert.equal(result.scrollY,0,`${route[0]} scroll restoration ${width}`);
  assert.ok(result.h1,`${route[0]} H1 absent ${width}`);
  assert.deepEqual(result.blankImages,[],`${route[0]} image absente ${width}`);
  assert.equal(result.tinyText,0,`${route[0]} texte principal < 12px ${width}`);
  assert.deepEqual(errors,[],`${route[0]} console errors ${width}: ${errors.join(' | ')}`);
  if(width<=768){
    const menu=page.locator('.mobile-menu summary');
    await expectVisible(menu,`${route[0]} menu mobile ${width}`);
    await menu.click();
    assert.equal(await page.locator('.mobile-menu[open]').count(),1,`${route[0]} menu ne s'ouvre pas ${width}`);
    await menu.click();
  }
  await page.screenshot({path:`qa-screenshots/${route[0]}-${width}.png`,fullPage:true});
  await page.close();
}
async function expectVisible(locator,label){assert.equal(await locator.isVisible(),true,label)}

for(const route of coreRoutes)for(const width of widths)await audit(route,width);
for(const route of extraRoutes)for(const width of [390,1366])await audit(route,width);

for(const width of widths){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.goto(base+'/devis/',{waitUntil:'networkidle'});
  const form=page.locator('[data-lead-form]');
  await form.locator('[name="ownership"]').selectOption({label:'Propriétaire occupant'});
  await form.locator('[name="projectTiming"]').selectOption({label:'Dans les 3 mois'});
  await form.locator('.next').click();
  await form.locator('[name="postalCode"]').fill('83000');
  await form.locator('[name="city"]').fill('Toulon');
  await form.locator('[name="propertyType"]').selectOption({label:'Maison individuelle'});
  await form.locator('[name="roofType"]').selectOption({label:'Tuiles canal'});
  await form.locator('[name="roofSurface"]').selectOption({label:'35 à 55 m²'});
  await form.locator('.next').click();
  await form.locator('[name="billRange"]').selectOption({label:'180 à 300 €'});
  await form.locator('[name="dayPresence"]').selectOption({label:'Souvent présent'});
  await form.locator('.next').click();
  assert.equal(await form.locator('[data-step="4"]').isVisible(),true,`étape 4 invisible ${width}`);
  assert.equal(await form.locator('.submit').isVisible(),true,`submit invisible ${width}`);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
  assert.equal(overflow,false,`form overflow step 4 ${width}`);
  await page.close();
}
await browser.close();
console.log('visual responsive V2 ok: 21 captures + form traversed at 320/375/390/768/1366');
