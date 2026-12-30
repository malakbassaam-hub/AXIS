// Exercise actual recorded evidence, event inspection and recovery rather than merely checking the static layout.
import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

async function open(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.keyboard.press('Escape');
  await expect(page.locator('.opening')).toHaveCount(0);
  await expect(page.locator('#loaded')).toBeVisible();
}

test('desktop replays actual events, detects historical mutations and exports the source artifact', async ({ page, baseURL }) => {
  const external: string[] = [];
  const errors: string[] = [];
  page.on('request', (request) => {
    if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== new URL(baseURL!).origin) external.push(request.url());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await open(page);
  await expect(page.locator('#provenance-label')).toContainText('RECORDED');
  await expect(page.locator('#matrix-table tbody tr')).toHaveCount(32);
  await page.locator('#path').selectOption('web-account');
  await page.locator('#scenario').selectOption('english-missing-usage');
  await page.locator('#variant').selectOption('anthropic-missing-usage');
  await page.locator('[data-protocol="anthropic"]').click();
  await expect(page.locator('#checks .check-failed')).toHaveCount(1);
  await expect(page.locator('#comparison')).toContainText('HISTORICAL MUTATION');
  await expect(page.locator('#comparison .contract-diff')).toContainText('sdk-parse');
  await page.locator('[data-space="ledger"]').click();
  await page.locator('#matrix-filter').selectOption('failures');
  await expect(page.locator('#matrix-table tbody tr')).toHaveCount(12);
  await page.locator('[data-space="observatory"]').click();
  await page.locator('#play').click();
  await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Pause replay');
  await page.locator('#play').click();
  await page.locator('#scrub').focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#scrub')).toHaveValue('1');
  await page.locator('#event-list button').first().click();
  await expect(page.locator('#payload')).toContainText('english-missing-usage');
  await page.locator('[data-space="ledger"]').click();
  const exported = page.waitForEvent('download');
  await page.locator('#export').click();
  const download = await exported;
  const path = await download.path();
  const artifact = JSON.parse(await readFile(path!, 'utf8'));
  expect(artifact.runs).toHaveLength(128);
  expect(artifact.security.tests).toHaveLength(3);
  expect(JSON.stringify(artifact)).not.toMatch(/[\u0600-\u06ff]/u);
  const complete = page.waitForEvent('download'); await page.locator('#export-all').click();
  expect(JSON.parse(await readFile((await (await complete).path())!, 'utf8'))).toEqual(JSON.parse(await readFile(resolve('public/evidence.json'),'utf8')));
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});

test('security boundary details expose the recorded approved and stopped request counts', async ({ page }) => {
  await open(page);
  await page.locator('[data-space="security"]').click();
  const approved = page.locator('[data-security-case="approve-ask"]');
  await approved.locator(':scope > summary').click();
  await expect(approved.locator('.boundary-counts strong')).toHaveText(['2', '1', '1']);
  await approved.locator('.boundary-data > summary').click();
  await expect(approved.locator('.boundary-data')).toContainText('record_note');
  const stopped = page.locator('[data-security-case="stop-pending"]');
  await stopped.locator(':scope > summary').click();
  await expect(stopped.locator('.boundary-counts strong')).toHaveText(['1', '0', '0']);
});

test('camera controls and the scene picker inspect real events, with an explicit fallback when WebGL is unavailable', async ({ page }, testInfo) => {
  await open(page);
  const canvas = page.locator('#scene canvas');
  await expect.poll(async () => await canvas.isVisible() || await page.locator('#view-3d').isDisabled()).toBe(true);
  if (!await canvas.isVisible()) {
    testInfo.annotations.push({ type: 'scope', description: 'WebGL unavailable in this browser session; verified complete 2D fallback.' });
    await expect(page.locator('#table-view')).toBeVisible();
    return;
  }
  const initial = await canvas.getAttribute('data-camera-state');
  await page.locator('[data-camera="right"]').click();
  await expect(canvas).not.toHaveAttribute('data-camera-state', initial!);
  await page.locator('[data-camera="reset"]').click();
  await expect(canvas).toHaveAttribute('data-camera-state', initial!);
  const picker = page.locator('#scene-event-pick');
  await picker.selectOption({ index: 0 });
  await expect(page.locator('#payload')).toContainText('english-text-and-tools');
  await page.locator('#scenario').selectOption('english-missing-usage');
  await page.locator('#variant').selectOption('anthropic-missing-usage');
  await expect(page.locator('.scene-failure')).toContainText('sdk-parse');
  await page.locator('.scene-failure').click();
  await expect(page.locator('#inspector-selection')).toContainText('Anthropic');
});

test('an empty imported recording has a direct recovery action', async ({ page }) => {
  await open(page);
  const artifact = JSON.parse(await readFile(resolve('public/evidence.json'), 'utf8'));
  artifact.runs = [];
  await page.locator('#file-input').setInputFiles({ name: 'empty.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(artifact)) });
  await expect(page.locator('#empty-restore')).toBeVisible();
  await page.locator('#empty-restore').click();
  await expect(page.locator('#loaded')).toBeVisible();
  await expect(page.locator('#provenance-label')).toContainText('RECORDED');
});

test('cached-input mutation reveals the independently checked accounting gap', async ({ page }) => {
  await open(page);
  await page.locator('#variant').selectOption('anthropic-cache-accounting');
  await page.locator('[data-protocol="anthropic"]').click();
  await expect(page.locator('#checks .check-failed')).toContainText('usage');
  await expect(page.locator('#comparison')).toContainText('DELIBERATE MUTATION');
  await expect(page.locator('#comparison .contract-diff')).toContainText('"input_tokens": 10');
  await expect(page.locator('#comparison .contract-diff')).toContainText('"input_tokens": 12');
});

test('import stays unverified, renders HTML-looking text inertly and rejects malformed files', async ({ page }) => {
  await open(page);
  const artifact = JSON.parse(await readFile(resolve('public/evidence.json'), 'utf8'));
  const first = artifact.runs.find((run: { scenario: string; path: string; mode: string; variant: string; protocol: string }) =>
    run.scenario === 'english-text-and-tools' && run.path === 'web-account' && run.mode === 'stream'
    && run.variant === 'baseline' && run.protocol === 'chat');
  first.events[0].payload = '<strong data-axis-fixture="inert">ordinary trace text</strong>';
  await page.locator('#file-input').setInputFiles({ name: 'local-copy.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(artifact)) });
  await expect(page.locator('#provenance-label')).toContainText('UNVERIFIED');
  await page.locator('#event-list button').first().click();
  await expect(page.locator('#payload')).toContainText('<strong');
  await expect(page.locator('#payload strong')).toHaveCount(0);
  await page.locator('#file-input').setInputFiles({ name: 'invalid.json', mimeType: 'application/json',
    buffer: Buffer.from('{"schemaVersion":999}') });
  await expect(page.locator('#message')).toContainText('rejected');
  await expect(page.locator('#provenance-label')).toContainText('UNVERIFIED');
  await page.locator('[data-space="ledger"]').click();
  await page.locator('#restore').click();
  await expect(page.locator('#provenance-label')).toHaveText('RECORDED · SCRIPTED PROVIDER');
});

test('mobile reduced-motion view supports Arabic RTL, keyboard controls and a complete 2D alternative', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await expect(page.locator('.opening')).toHaveCount(0);
  await expect(page.locator('#table-view')).toBeVisible();
  await expect(page.locator('#table-view tbody tr')).not.toHaveCount(0);
  await page.locator('#guide-open').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#guide')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#guide')).not.toBeVisible();
  await page.locator('#locale-toggle').click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('#payload')).toHaveAttribute('dir', 'ltr');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  expect(overflow).toBe(false);
  await page.screenshot({ path: `test-results/mobile-arabic-${process.env.AXIS_ENGINE ?? 'chromium'}.png`, fullPage: true });
});

test('failed evidence loading offers a working retry', async ({ page }) => {
  let failed = false;
  await page.route('**/evidence.json', async (route) => {
    if (!failed) { failed = true; await route.fulfill({ status: 503, body: 'not available' }); }
    else await route.continue();
  });
  await page.goto('/');
  await page.keyboard.press('Escape');
  await expect(page.locator('#retry')).toBeVisible();
  await page.locator('#retry').click();
  await expect(page.locator('#loaded')).toBeVisible();
});

test('WebGL failure exposes the same evidence through the 2D table', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') return null;
      return original.apply(this, [type, ...args] as never);
    } as typeof original;
  });
  await open(page);
  await expect(page.locator('#table-view')).toBeVisible();
  await expect(page.locator('#view-3d')).toBeDisabled();
  await expect(page.locator('#message')).toContainText('3D rendering is unavailable');
});
