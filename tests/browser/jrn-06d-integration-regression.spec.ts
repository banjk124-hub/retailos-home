import { expect, test } from '@playwright/test';

const auditSession = {
  name: 'Trương Dương',
  employeeCode: '20286233',
  department: 'FMCG',
  departmentId: 'fmcg',
  signedInAt: '2026-01-01T00:00:00.000Z',
};

async function openStocktake(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: /^thư viện$/i }).first().click();
  const library = page.getByRole('button', { name: /mở thư viện kiểm kê/i }).first();
  await expect(library).toBeVisible();
  await library.click({ force: true });
  await page.getByRole('button', { name: /^kiểm kê/i }).first().click();
  await expect(page.locator('.stocktake-page-shell')).toBeVisible();
  await expect(page.locator('.journey-page-host')).toHaveAttribute('data-journey-phase', 'idle');
}

test('JRN-06D shared exit confirmation supports Escape, focus wrapping and keyboard Confirm', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript((session) => {
    localStorage.setItem('retailos.session.v2', JSON.stringify(session));
  }, auditSession);
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();

  await openStocktake(page);
  const zoneInput = page.locator('#stocktake-zone');
  await zoneInput.fill('JRN06D-KEEP');
  const homeAction = page.getByRole('navigation', { name: 'Điều hướng kiểm kê' })
    .getByRole('button', { name: 'Trang chủ' });

  await homeAction.click();
  const dialog = page.getByRole('alertdialog', { name: 'Rời trang kiểm kê?' });
  const stay = dialog.getByRole('button', { name: 'Tiếp tục kiểm kê' });
  const confirm = dialog.getByRole('button', { name: 'Bỏ nội dung' });
  await expect(dialog).toBeVisible();
  await expect(stay).toBeFocused();

  // Escape is the keyboard equivalent of Stay; no feature state may be lost.
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.stocktake-page-shell')).toBeVisible();
  await expect(zoneInput).toHaveValue('JRN06D-KEEP');

  await homeAction.click();
  await expect(dialog).toBeVisible();
  await expect(stay).toBeFocused();

  // The two-action focus trap wraps in both directions without escaping the dialog.
  await page.keyboard.press('Shift+Tab');
  await expect(confirm).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(stay).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(confirm).toBeFocused();

  // Confirm through the keyboard must continue the suspended Home navigation.
  await page.keyboard.press('Enter');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.home-main')).toBeVisible();
  await expect(page.locator('.stocktake-page-shell')).toHaveCount(0);
});

test('JRN-06D App-owned Logout exits the authenticated Journey without adding a Login destination', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript((session) => {
    localStorage.setItem('retailos.session.v2', JSON.stringify(session));
  }, auditSession);
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();
  await expect(page.locator('.journey-page-host')).toBeVisible();

  await page.getByRole('button', { name: 'Đăng xuất' }).click();

  // App owns session cleanup and returns to Login after its existing exit lifecycle.
  await expect(page.locator('main.login-experience')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('.journey-page-host')).toHaveCount(0);
  await expect(page.locator('.retailos-interface')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('retailos.session.v2'))).toBeNull();
  expect(pageErrors, 'Logout must not leave an uncaught Journey/App error').toEqual([]);
});
