import { expect, test } from '@playwright/test';

const fixture = '/tests/fixtures/hamper-auth-shell.html';

test('02C authenticated Shell integration keeps Hamper modal ownership, focus and scroll lifecycle coherent', async ({ page, context }) => {
  await context.addInitScript(() => {
    const encode = (value: string) => btoa(value).replace(/=/g, '').replace(/\\+/g, '-').replace(/\\//g, '_');
    const ownerId = 'employee-a';
    const now = Math.floor(Date.now() / 1000);
    const header = encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = encode(JSON.stringify({
      sub: ownerId, aud: 'authenticated', role: 'authenticated',
      email: ownerId + '@example.test', iat: now, exp: now + 3600,
    }));
    localStorage.setItem('retailos.supabase.auth.v1', JSON.stringify({
      access_token: header + '.' + payload + '.fixture-signature',
      token_type: 'bearer', expires_in: 3600, expires_at: now + 3600,
      refresh_token: 'fixture-refresh-token',
      user: {
        id: ownerId, aud: 'authenticated', role: 'authenticated',
        email: ownerId + '@example.test',
        app_metadata: { provider: 'email', providers: ['email'] },
        user_metadata: {}, created_at: new Date().toISOString(),
      },
    }));
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(fixture + '?reset=1');
  await expect(page.locator('#ready')).toHaveText('ready');
  await page.getByTestId('open-tet-page').click();
  await expect(page.getByRole('heading', { name: 'Không gian Tết' })).toBeVisible();
  await page.getByRole('button', { name: /Hamper tự chọn/ }).click();
  await expect(page.locator('.hamper-vs01')).toBeVisible();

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
  await expect(detail).toContainText('Bơ lạt Anchor 200G');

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
});
