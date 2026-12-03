import { writeFile } from 'node:fs/promises';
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
  await expect(page.locator('tbody tr')).toHaveCount(100);
  await expect(page.locator('tbody')).toContainText('Loại trừ');
  await expect(page.locator('tbody')).toContainText('Cần kiểm tra');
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
  const mainBox = await page.locator('main').boundingBox();
  const dockBox = await page.locator('.bottomnav').boundingBox();
  expect(mainBox).not.toBeNull();
  expect(dockBox).not.toBeNull();
  expect(dockBox!.y).toBeGreaterThanOrEqual(mainBox!.y + mainBox!.height - 1);
  await page.getByLabel('Chọn phương án').selectOption('editorial');
  await expect(page.locator('body')).toHaveClass(/variant-editorial/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const duration = await page.locator('.page').evaluate((el) => getComputedStyle(el).animationDuration);
  expect(duration).toMatch(/1ms|0.001s/);
});


test('captures matched Desktop and Mobile visual evidence for all four variants', async ({ page }, testInfo) => {
  const variants = ['quiet', 'contextual', 'editorial', 'command'];
  const evidence = [];

  for (const variant of variants) {
    await page.getByLabel('Chọn phương án').selectOption(variant);
    await expect(page.locator('body')).toHaveClass(new RegExp(`variant-${variant}`));

    for (const viewport of [
      { name: 'desktop-1440x900', width: 1440, height: 900 },
      { name: 'mobile-390x844', width: 390, height: 844 },
    ]) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const prototypeControls = await page.addStyleTag({ content: '.prototypebar { display: none !important; }' });
      await page.screenshot({
        path: testInfo.outputPath(`visual-evidence/${variant}-home-${viewport.name}.png`),
        fullPage: true,
        animations: 'disabled',
      });
      await prototypeControls.evaluate((style) => style.remove());
      const metrics = await page.evaluate(() => {
        const selectors = ['.app', '.rail', '.bottomnav', '.topbar', '.stage', '.feature', '.quickpanel', '.module'];
        return {
          viewport: { width: window.innerWidth, height: window.innerHeight },
          document: {
            scrollWidth: document.documentElement.scrollWidth,
            scrollHeight: document.documentElement.scrollHeight,
            clientWidth: document.documentElement.clientWidth,
          },
          elements: Object.fromEntries(selectors.map((selector) => {
            const element = document.querySelector(selector);
            if (!element) return [selector, null];
            const rect = element.getBoundingClientRect();
            const style = getComputedStyle(element);
            return [selector, {
              x: Math.round(rect.x), y: Math.round(rect.y),
              width: Math.round(rect.width), height: Math.round(rect.height),
              display: style.display, position: style.position,
              backgroundColor: style.backgroundColor, color: style.color,
              borderRadius: style.borderRadius, boxShadow: style.boxShadow,
              fontSize: style.fontSize, animationDuration: style.animationDuration,
            }];
          })),
        };
      });
      evidence.push({ variant, viewport: viewport.name, ...metrics });
    }
  }

  await page.getByLabel('Chọn phương án').selectOption('contextual');
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const state of [
    { name: 'library', width: 1440, height: 900, action: () => page.getByRole('button', { name: /Thư viện/ }).first().click() },
    { name: 'import', width: 1440, height: 900, action: () => page.getByRole('button', { name: /Nhập dữ liệu/ }).first().click() },
    { name: 'import-mobile', width: 390, height: 844, action: () => page.getByRole('button', { name: /Nhập dữ liệu/ }).first().click() },
    { name: 'login', width: 1440, height: 900, action: () => page.getByRole('button', { name: 'Login scene' }).click() },
    { name: 'login-mobile-keyboard-focus', width: 390, height: 844, action: () => page.getByRole('button', { name: 'Login scene' }).click() },
  ]) {
    await page.setViewportSize({ width: state.width, height: state.height });
    await state.action();
    if (state.name === 'login-mobile-keyboard-focus') await page.getByLabel('Mã nhân viên').focus();
    const prototypeControls = await page.addStyleTag({ content: '.prototypebar { display: none !important; }' });
    await page.screenshot({
      path: testInfo.outputPath(`visual-evidence/contextual-${state.name}-${state.width}x${state.height}.png`),
      fullPage: true,
      animations: 'disabled',
    });
    await prototypeControls.evaluate((style) => style.remove());
  }

  await writeFile(
    testInfo.outputPath('visual-evidence/computed-styles-and-layout.json'),
    JSON.stringify(evidence, null, 2),
  );
});
