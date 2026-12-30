import {test,expect} from '@playwright/test';
test('default English content stays English across all spaces and genuine Unicode evidence is explicit',async({page})=>{
 await page.goto('/');await page.keyboard.press('Escape');await expect(page.locator('#loaded')).toBeVisible();
 await expect(page.locator('html')).toHaveAttribute('lang','en');await expect(page.locator('#scenario')).toHaveValue('english-text-and-tools');
 for(const space of ['observatory','regression','security','ledger']) {
  await page.locator(`button[data-space="${space}"]`).click();
  expect(await page.locator('body').innerText()).not.toMatch(/[\u0600-\u06ff]/u);
 }
 await page.locator('button[data-space="regression"]').click();await page.locator('[data-check="text"]>summary').click();
 await expect(page.locator('[data-check="text"] .check-value pre').first()).toContainText('I am searching the index.');
 await page.locator('#scenario').selectOption('counted-text-and-tools');
 await page.locator('[data-check="text"]>summary').click();
 await expect(page.locator('[data-check="text"] .check-value pre').first()).toContainText('أبحث في الفهرس.');
 await expect(page.locator('.fixture-note')).toContainText('Unicode preservation');
 await page.locator('#locale-toggle').click();await expect(page.locator('html')).toHaveAttribute('dir','rtl');
 await expect(page.locator('[data-check="text"] .check-value pre').first()).toContainText('أبحث في الفهرس.');
 await page.locator('#locale-toggle').click();await page.locator('#scenario').selectOption('english-text-and-tools');
 expect(await page.locator('body').innerText()).not.toMatch(/[\u0600-\u06ff]/u);
});
