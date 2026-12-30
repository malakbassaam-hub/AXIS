import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
async function open(page: import('@playwright/test').Page) {
  await page.goto('/'); await page.keyboard.press('Escape'); await expect(page.locator('#loaded')).toBeVisible();
}
test('Revelation is immediately skippable and clearly illustrative', async ({ page }) => {
  await page.goto('/'); await expect(page.locator('.revelation')).toBeVisible();
  await expect(page.locator('.revelation-disclaimer')).toContainText('Illustrative');
  await page.locator('.opening-skip').click(); await expect(page.locator('.opening')).toHaveCount(0);
  await expect(page.locator('#guide-open')).toBeFocused();
});
test('actual mode changes rebuild topology, protocol focus dims context, and accounting focus exposes evidence', async ({ page }) => {
  await open(page); const canvas = page.locator('#scene canvas'); await expect(canvas).toBeVisible();
  const before = await canvas.getAttribute('data-fabric-fingerprint');
  const count = Number(await canvas.getAttribute('data-total-nodes'));
  await page.locator('#isolate').click(); await expect(page.locator('#isolate')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.scene-lane-caption:visible')).toHaveCount(1);
  await expect.poll(async()=>Number(await canvas.getAttribute('data-dimmed-nodes'))).toBeGreaterThan(0);
  expect(Number(await canvas.getAttribute('data-total-nodes'))).toBe(count);
  await page.locator('#isolate').click(); await page.locator('#mode').selectOption('whole');
  await expect(canvas).not.toHaveAttribute('data-fabric-fingerprint',before!);
  await page.locator('#cache-experiment').click();
  await expect(page.locator('#inspection-story .finding')).toContainText('usage');
  await expect(page.locator('#inspection-story .expected-observed')).toContainText('"input_tokens": 10');
  await expect(page.locator('#inspection-story .expected-observed')).toContainText('"input_tokens": 12');
  await expect(page.locator('.test-references a').first()).toHaveAttribute('href','cached-usage-test.txt');
  await page.locator('.raw-disclosure > summary').click(); await expect(page.locator('#payload')).toBeVisible();
  await page.locator('#variant').selectOption('baseline'); await page.locator('[data-inspect-layer]').last().click();
  await expect(page.locator('.finding')).toHaveCount(0);
});
test('investigation spaces keep one primary workflow visible and preserve case data', async ({ page }) => {
  await open(page); await page.locator('[data-space="security"]').click();
  await expect(page.locator('#observatory')).not.toBeVisible(); await expect(page.locator('#evidence')).toBeVisible();
  await expect(page.locator('[data-security-case="deny-trust"] .boundary-counts strong')).toHaveText(['2','0','0']);
  await page.locator('[data-space="ledger"]').click(); await expect(page.locator('#matrix')).toBeVisible();
  await page.locator('[data-open-run]').first().click(); await expect(page.locator('#observatory')).toBeVisible();
});
test('a valid singleton recording remains inspectable without a curve error', async ({ page }) => {
  const errors: string[]=[]; page.on('pageerror',error=>errors.push(error.message)); await open(page);
  const data=JSON.parse(await readFile('public/evidence.json','utf8'));
  data.runs=data.runs.filter((r: {path:string;mode:string;variant:string;scenario:string;protocol:string})=>r.path==='web-account'
    &&r.mode==='stream'&&r.variant==='baseline'&&r.scenario==='english-text-and-tools'&&r.protocol==='chat');
  data.runs[0].events=data.runs[0].events.slice(0,1);
  await page.locator('#file-input').setInputFiles({name:'singleton.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  await expect(page.locator('#provenance-label')).toContainText('UNVERIFIED');
  await expect(page.locator('#event-list button')).toHaveCount(1); expect(errors).toEqual([]);
});
