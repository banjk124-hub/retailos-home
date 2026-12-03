import { expect, test } from '@playwright/test';

const prototype = '/docs/prototypes/ps-07/';

test.beforeEach(async ({ page }) => {
  page.on('console', (message) => {
    if (message.type() === 'error') console.error(`[browser console] ${message.text()}`);
  });
  page.on('pageerror', (error) => console.error(`[browser pageerror] ${error.stack || error.message}`));
  await page.goto(prototype);
  await expect(page.locator('body')).toHaveClass(/variant-contextual/);
});

test('Home → Library navigation and live search', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Chào buổi sáng.' })).toBeVisible();
  await page.getByRole('button', { name: /Thư viện/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Thư viện nghiệp vụ' })).toBeVisible();
  await page.getByPlaceholder(/Tìm chức năng/).fill('Kiểm kê');
  await expect(page.locator('.group').filter({ hasText: 'Kiểm kê' })).toBeVisible();
  await expect(page.locator('.group').filter({ hasText: 'Báo cáo' })).toBeHidden();
});

test('Stocktake Import supports zone navigation, edit, dirty and save feedback', async ({ page }) => {
  await page.getByRole('button', { name: /Nhập dữ liệu/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Nhập file kiểm kê' })).toBeVisible();
  await page.getByRole('button', { name: 'Chỉnh sửa' }).click();
  const quantity = page.locator('tbody input[type="number"]').first();
  await quantity.fill('25');
  await expect(page.locator('#dirty')).toHaveText('1');
  await page.getByRole('button', { name: 'Lưu vùng' }).click();
  await expect(page.locator('#dirty')).toHaveText('0');
  await expect(page.getByRole('status').filter({ hasText: 'Đã lưu fixture demo' })).toBeVisible();
  await page.getByRole('button', { name: /QUẦY B/ }).click();
  await expect(page.getByRole('heading', { name: 'QUẦY B' })).toBeVisible();
});

test('Login validates empty employee code and simulates identity handoff', async ({ page }) => {
  await page.getByRole('button', { name: 'Login scene' }).click();
  await page.getByRole('button', { name: 'Đăng nhập →' }).click();
  await expect(page.getByText('Vui lòng nhập mã nhân viên.')).toBeVisible();
  await page.getByLabel('Mã nhân viên').fill('12345');
  await page.getByRole('button', { name: 'Đăng nhập →' }).click();
  await expect(page.getByRole('heading', { name: 'Chào buổi sáng.' })).toBeVisible({ timeout: 3000 });
});

test('Settings and Update Center remain a non-activating regression probe', async ({ page }) => {
  await page.locator('.rail button[aria-label="Cài đặt"]').click();
  await expect(page.getByRole('dialog', { name: 'Cài đặt' })).toBeVisible();
  await page.getByRole('dialog', { name: 'Cài đặt' }).getByRole('button', { name: 'Mở' }).first().click();
  await expect(page.getByRole('heading', { name: 'Trung tâm cập nhật' })).toBeVisible();
  await page.getByRole('button', { name: 'Xác nhận cập nhật' }).click();
  await expect(page.getByText('Activation bị vô hiệu trong prototype')).toBeVisible();
});

test('responsive Mobile navigation, variant switching and reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.bottomnav')).toBeVisible();
  await expect(page.locator('.rail')).toBeHidden();
  await page.getByLabel('Chọn phương án').selectOption('editorial');
  await expect(page.locator('body')).toHaveClass(/variant-editorial/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const duration = await page.locator('.page').evaluate((el) => getComputedStyle(el).animationDuration);
  expect(duration).toMatch(/1ms|0.001s/);
});
