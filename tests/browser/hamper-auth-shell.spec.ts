import { expect, test } from '@playwright/test';

const fixture = '/tests/fixtures/hamper-auth-shell.html';

async function seedAuth(page: import('@playwright/test').Page) {
  await page.goto(fixture + '?seed=1');
  await expect(page.locator('#ready')).toHaveText('seed');
  await page.evaluate(() => {
    const encode = (value: string) => btoa(value).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
    const ownerId = 'employee-a';
    sessionStorage.setItem('hamper-test-owner', ownerId);
    const now = Math.floor(Date.now() / 1000);
    const header = encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = encode(JSON.stringify({ sub: ownerId, aud: 'authenticated', role: 'authenticated', email: ownerId + '@example.test', iat: now, exp: now + 3600 }));
    localStorage.setItem('retailos.supabase.auth.v1', JSON.stringify({
      access_token: header + '.' + payload + '.fixture-signature',
      token_type: 'bearer', expires_in: 3600, expires_at: now + 3600,
      refresh_token: 'fixture-refresh-token',
      user: { id: ownerId, aud: 'authenticated', role: 'authenticated', email: ownerId + '@example.test', app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: {}, created_at: new Date().toISOString() },
    }));
  });
}

async function openTetFromRealHome(page: import('@playwright/test').Page) {
  const tetLauncher = page.getByRole('button', { name: /Tết.*Không gian nghiệp vụ mùa Tết/ });
  await expect(tetLauncher).toBeVisible();
  await tetLauncher.click();
  await expect(page.getByRole('heading', { name: 'Không gian Tết' })).toBeVisible();
}

async function openHamperFromRealHome(page: import('@playwright/test').Page) {
  await openTetFromRealHome(page);
  await page.getByRole('button', { name: /Hamper tự chọn/ }).click();
  await expect(page.locator('.hamper-vs01')).toBeVisible();
}

test('02C authenticated Shell integration keeps Hamper modal ownership, focus and scroll lifecycle coherent', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAuth(page);
  await page.goto(fixture + '?reset=1');
  await expect(page.locator('#ready')).toHaveText('ready');
  await expect(page.locator('.journey-page-surface--active')).toHaveAttribute('data-page-key', 'home');
  await openHamperFromRealHome(page);

  const shellLayer = page.locator('.shell-navigation-transition-layer');
  await expect(shellLayer).toHaveCount(1);

  const search = page.getByRole('textbox', { name: 'Tìm sản phẩm' });
  await search.fill('Bơ lạt Anchor');
  const productTrigger = page.locator('.hamper-vs01__product').getByRole('button', { name: /Bơ lạt Anchor/ });
  await productTrigger.click();

  const detail = page.getByRole('dialog', { name: 'Chi tiết sản phẩm' });
  await expect(detail).toBeVisible();
  await expect(shellLayer).toHaveCount(0);
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
  await expect(detail.getByRole('button', { name: 'Đóng chi tiết' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(detail.getByRole('button', { name: 'Thêm vào bộ quà' })).toBeFocused();

  await detail.getByRole('button', { name: 'Thêm vào bộ quà' }).click();
  const destination = page.getByRole('dialog', { name: 'Thêm vào bộ quà nào?' });
  await expect(destination).toBeVisible();
  await expect(shellLayer).toHaveCount(0);
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
  await expect(destination.getByRole('button', { name: 'Đóng' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(destination).toHaveCount(0);
  await expect(detail).toBeVisible();
  await expect(shellLayer).toHaveCount(0);
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');

  await page.keyboard.press('Escape');
  await expect(detail).toHaveCount(0);
  await expect(shellLayer).toHaveCount(1);
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
  await expect(productTrigger).toBeFocused();

  // Exercise the Working Session recovery surface's explicitly-owned abandon confirmation.
  await productTrigger.click();
  await page.getByRole('dialog', { name: 'Chi tiết sản phẩm' }).getByRole('button', { name: 'Thêm vào bộ quà' }).click();
  const createDestination = page.getByRole('dialog', { name: 'Thêm vào bộ quà nào?' });
  await createDestination.getByRole('button', { name: 'Tạo công việc mới' }).click();
  await createDestination.getByRole('textbox', { name: 'Tên bộ quà', exact: true }).fill('02C draft modal fixture');
  await createDestination.getByRole('button', { name: 'Xác nhận thêm' }).click();
  await expect(page.locator('.hamper-vs01__active-draft-name')).toContainText('02C draft modal fixture');
  await expect(createDestination).toHaveCount(0);
  await page.locator('.hamper-vs01__header-actions').getByRole('button', { name: /^Công việc/ }).click();
  const workDrawer = page.locator('.hamper-vs01__draft-inspector');
  await expect(workDrawer).toBeVisible();
  await workDrawer.getByRole('button', { name: 'Công việc cần tiếp tục' }).click();
  await expect(page.locator('.hamper-vs02')).toBeVisible();
  const sessionCard = page.locator('.hamper-vs02__draft-card').filter({ hasText: '02C draft modal fixture' });
  await expect(sessionCard).toBeVisible();
  const abandonTrigger = sessionCard.getByRole('button', { name: 'Bỏ công việc' });
  await expect(abandonTrigger).toBeEnabled();
  await abandonTrigger.click();
  const deleteDialog = page.getByRole('alertdialog', { name: 'Bỏ công việc chưa xác nhận?' });
  await expect(deleteDialog).toBeVisible();
  await expect(shellLayer).toHaveCount(0);
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
  await expect(deleteDialog.getByRole('button', { name: 'Giữ lại' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(deleteDialog).toHaveCount(0);
  await expect(shellLayer).toHaveCount(1);
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
  await expect(abandonTrigger).toBeFocused();

  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => page.evaluate(() => {
    const content = document.querySelector('.hamper-vs02__main')?.getBoundingClientRect();
    const dock = document.querySelector('.mobile-shell-navigation .liquid-dock')?.getBoundingClientRect();
    return content && dock ? content.top >= dock.bottom : false;
  })).toBe(true);
});

test('02C Hamper scanner suppresses Shell navigation and keeps focus in the full-screen surface', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAuth(page);
  await page.goto(fixture + '?reset=1');
  await expect(page.locator('#ready')).toHaveText('ready');
  await expect(page.locator('.journey-page-surface--active')).toHaveAttribute('data-page-key', 'home');
  await openTetFromRealHome(page);

  // Scanner support is checked during Hamper render. Apply the iPhone identity
  // after Home/Journey boot but before entering Hamper, not during app initialization.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
    });
  });
  await page.getByRole('button', { name: /Hamper tự chọn/ }).click();
  await expect(page.locator('.hamper-vs01')).toBeVisible();

  const shellLayer = page.locator('.shell-navigation-transition-layer');
  await expect(shellLayer).toHaveCount(1);
  await page.getByRole('button', { name: /Quét mã/ }).click();
  const scanner = page.getByRole('dialog', { name: 'Tra cứu sản phẩm' });
  await expect(scanner).toBeVisible();
  await expect(shellLayer).toHaveCount(0);
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
  await expect(scanner).toContainText('RETAILOS');
  await expect(scanner.locator(':focus')).toHaveCount(1);

  // Hamper owns this presentation: portal it out of Journey's clipped/composited
  // Page surface so iOS WebKit cannot shrink the fixed camera frame to that ancestor.
  await expect.poll(() => scanner.evaluate((node) => node.parentElement === document.body)).toBe(true);
  const geometry = await scanner.evaluate((node) => {
    const rect = node.getBoundingClientRect();
    return { position: getComputedStyle(node).position, width: rect.width, height: rect.height,
      viewportWidth: window.visualViewport?.width ?? window.innerWidth,
      viewportHeight: window.visualViewport?.height ?? window.innerHeight };
  });
  expect(geometry.position).toBe('fixed');
  expect(Math.abs(geometry.width - geometry.viewportWidth)).toBeLessThanOrEqual(1);
  expect(Math.abs(geometry.height - geometry.viewportHeight)).toBeLessThanOrEqual(1);

  await page.keyboard.press('Escape');
  await expect(scanner).toHaveCount(0);
  await expect(shellLayer).toHaveCount(1);
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
});
