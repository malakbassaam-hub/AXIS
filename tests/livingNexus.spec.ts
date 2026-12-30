import {test,expect} from '@playwright/test';
test('opening retains its eleven layer values without CSP violations or console errors',async({page})=>{
 const errors:string[]=[];page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.addInitScript(()=>{(window as unknown as {axisCsp:string[]}).axisCsp=[];addEventListener('securitypolicyviolation',e=>(window as unknown as {axisCsp:string[]}).axisCsp.push(e.violatedDirective));});
 await page.goto('/');await expect(page.locator('.revelation-fiber')).toHaveCount(11);
 expect(await page.locator('.revelation-fiber').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).getPropertyValue('--layer').trim()))).toEqual(Array.from({length:11},(_,i)=>String(i)));
 await page.waitForTimeout(900);expect(await page.evaluate(()=>(window as unknown as {axisCsp:string[]}).axisCsp)).toEqual([]);
 await page.locator('.opening-skip').click();expect(errors).toEqual([]);
});
async function open(page:import('@playwright/test').Page){await page.goto('/');await page.keyboard.press('Escape');await expect(page.locator('#scene canvas')).toBeVisible();}
test('living layers animate immediately and freeze independently from recorded time',async({page})=>{
 await open(page);const c=page.locator('#scene canvas');
 expect(Number(await c.getAttribute('data-active-pulses'))).toBeGreaterThan(24);
 const time=await c.getAttribute('data-motion-time'),recorded=await page.locator('#recorded-time').innerText();
 await expect(c).not.toHaveAttribute('data-motion-time',time!);await expect(page.locator('#recorded-time')).toHaveText(recorded);
 expect(Number(await c.getAttribute('data-illuminated-nodes'))).toBeGreaterThan(4);
 await page.locator('#ambient-toggle').click();const paused=await c.getAttribute('data-motion-time');
 await page.waitForTimeout(900);await expect(c).toHaveAttribute('data-motion-time',paused!);
 await expect(c).toHaveAttribute('data-active-pulses','0');
 await page.locator('#ambient-toggle').click();await expect(c).not.toHaveAttribute('data-motion-time',paused!);
});
test('repeated real path switching and clear preserve the camera and evidence composition',async({page})=>{
 await open(page);const c=page.locator('#scene canvas');const camera=await c.getAttribute('data-camera-state'),topology=await c.getAttribute('data-topology-fingerprint');
 for(const protocol of ['chat','responses','anthropic','gemini','chat','anthropic']){
  await page.locator(`[data-protocol="${protocol}"]`).click();await expect(page.locator('#inspector-selection .inspector-protocol')).toContainText(protocol==='chat'?'OpenAI Chat':protocol==='responses'?'OpenAI Responses':protocol==='anthropic'?'Anthropic':'Gemini');
  await expect(c).toHaveAttribute('data-camera-state',camera!);await expect(c).toHaveAttribute('data-topology-fingerprint',topology!);
  await page.waitForTimeout(180);expect(Number(await c.getAttribute('data-active-pulses'))).toBeGreaterThan(8);
 }
 await expect.poll(async()=>Number(await c.getAttribute('data-dimmed-nodes'))).toBeGreaterThan(0);
 await page.locator('#clear-selection').click();await expect(c).toHaveAttribute('data-selected-node','');
 await expect(c).toHaveAttribute('data-camera-state',camera!);
});
test('scenario rebuilds dispose old resources and keep repeated transitions bounded',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await open(page);const c=page.locator('#scene canvas');
 const geometryCount=Number(await c.getAttribute('data-geometry-count'));
 for(let i=0;i<12;i++){
  await page.locator('#scenario').selectOption(i%2?'english-text-and-tools':'english-missing-usage');
  await page.locator('#mode').selectOption(i%2?'stream':'whole');
  expect(Number(await c.getAttribute('data-geometry-count'))).toBeLessThanOrEqual(geometryCount);
 }
 expect(Number(await c.getAttribute('data-resource-disposals'))).toBeGreaterThan(100);
 await expect(page.locator('#inspector-selection')).toContainText('english-text-and-tools');expect(errors).toEqual([]);
});
test('common desktop layouts expose the complete network canvas without initial scrolling',async({page})=>{
 for(const [width,height] of [[1366,768],[1440,900],[1920,1080]]){
  await page.setViewportSize({width,height});await open(page);const canvas=(await page.locator('#scene canvas').boundingBox())!;
  expect(canvas.y).toBeLessThan(height*.5);expect(canvas.y+canvas.height).toBeLessThanOrEqual(height+1);
  expect(canvas.width).toBeGreaterThan(width*.57);expect(canvas.height).toBeGreaterThan(340);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)).toBe(false);
 }
});
test('top navigation opens its named space and reduced motion has no automatic layers',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/');await expect(page.locator('#loaded')).toBeVisible();
 await expect(page.locator('#table-view')).toBeVisible();await expect(page.locator('#ambient-toggle')).toBeDisabled();
 await page.locator('.top-nav a[href="#matrix"]').click();await expect(page.locator('#matrix')).toBeVisible();
 await page.locator('.top-nav a[href="#scope"]').click();await expect(page.locator('#scope')).toBeVisible();
 await page.locator('.top-nav a[href="#workspace"]').click();await expect(page.locator('#observatory')).toBeVisible();
 await page.locator('#view-3d').click();const c=page.locator('#scene canvas');await expect(c).toBeVisible();
 await expect(c).toHaveAttribute('data-ambient','false');await expect(c).toHaveAttribute('data-active-pulses','0');
});
