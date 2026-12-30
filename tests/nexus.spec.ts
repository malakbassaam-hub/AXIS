import {test,expect} from '@playwright/test';import {mkdir} from 'node:fs/promises';
async function open(page:import('@playwright/test').Page){await page.goto('/');await page.keyboard.press('Escape');await expect(page.locator('#scene canvas')).toBeVisible();}
test('automatic ambient motion pauses independently of replay, and node selection never moves the camera',async({page})=>{
 await open(page);const c=page.locator('#scene canvas');const first=await c.getAttribute('data-render-frame');
 await expect(c).not.toHaveAttribute('data-render-frame',first!);const camera=await c.getAttribute('data-camera-state');const count=await c.getAttribute('data-total-nodes');
 const targets=JSON.parse((await c.getAttribute('data-pick-targets'))!);const box=(await c.boundingBox())!;
 const target=targets.filter((v:{x:number;y:number})=>v.x>35&&v.x<box.width-35&&v.y>65&&v.y<box.height-85)
  .sort((a:{x:number;y:number},b:{x:number;y:number})=>Math.abs(a.x-box.width/2)-Math.abs(b.x-box.width/2))[0];
 await c.click({position:{x:target.x,y:target.y}});
 await expect.poll(async()=>Number(await c.getAttribute('data-dimmed-nodes'))).toBeGreaterThan(0);
 await expect(c).toHaveAttribute('data-camera-state',camera!);await expect(c).toHaveAttribute('data-total-nodes',count!);
 expect(Number(await c.getAttribute('data-min-node-opacity'))).toBeGreaterThan(0);
 await page.locator('#clear-selection').click();await expect(c).toHaveAttribute('data-selected-node','');
 await expect.poll(async()=>Number(await c.getAttribute('data-min-node-opacity'))).toBeGreaterThan(.95);
 await page.locator('#ambient-toggle').click();await expect(c).toHaveAttribute('data-ambient','false');await page.waitForTimeout(850);
 const paused=await c.getAttribute('data-render-frame');await page.waitForTimeout(200);await expect(c).toHaveAttribute('data-render-frame',paused!);
 await page.locator('#play').click();await expect(page.locator('#play')).toHaveAttribute('aria-label','Pause replay');await expect(c).not.toHaveAttribute('data-render-frame',paused!);
});
test('recorded field vertices inspect their actual JSON pointer and value',async({page})=>{
 await open(page);const picker=page.locator('#scene-event-pick');const option=await picker.locator('option').filter({hasText:'FIELD'}).first().getAttribute('value');
 await picker.selectOption(option!);await expect(page.locator('.selected-assertion')).toContainText('Recorded field');
 await page.locator('.raw-disclosure>summary').click();await expect(page.locator('#payload')).toContainText('"pointer"');await expect(page.locator('#payload')).toContainText('"value"');
});
test('all English independent categories expand with keyboard controls',async({page})=>{
 await open(page);await page.locator('[data-space="regression"]').click();
 for(const id of ['text','toolCalls','finish','usage']){const d=page.locator(`[data-check="${id}"]`);await expect(d).not.toHaveAttribute('open','');
  await d.locator('summary').focus();await page.keyboard.press('Enter');await expect(d).toHaveAttribute('open','');await expect(d.locator('.check-value')).toHaveCount(2);
  if(id==='text'){await expect(d.locator('.fixture-note')).toHaveCount(0);await expect(d.locator('.check-value pre').first()).toContainText('I am searching the index.');}
  await page.keyboard.press('Enter');await expect(d).not.toHaveAttribute('open','');}
});
test('selected integrity report preserves provenance, check values and recorded security counts in a real PDF',async({page})=>{
 await open(page);await page.locator('#cache-experiment').click();await page.locator('[data-space="ledger"]').click();await page.locator('#report-open').click();
 const report=page.locator('#axis-integrity-report');await expect(report).toBeVisible();expect(await report.innerText()).not.toMatch(/[\u0600-\u06ff]/u);await expect(report).toContainText('not live execution');
 await expect(report).toContainText('"input_tokens": 10');await expect(report).toContainText('"input_tokens": 12');await expect(report.locator('tbody tr')).toHaveCount(3);
 const review=process.env.AXIS_REVIEW==='v21'?'v21':'v22';await mkdir(`test-results/export`,{recursive:true});const product=process.env.AXIS_BROWSER?.includes('msedge')?'edge':'chromium';
 const pdf=await page.pdf({path:`test-results/export/selected-${product}.pdf`,format:'A4',printBackground:true});
 expect(pdf.subarray(0,5).toString()).toBe('%PDF-');expect(pdf.length).toBeGreaterThan(10000);
 await report.locator('[data-close-report]').click();await expect(report).toHaveCount(0);
});
