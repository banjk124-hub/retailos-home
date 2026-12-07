import { expect, test } from '@playwright/test';
import { seedAuthenticatedSession } from './auth-fixtures';

test('Home Module Library is an adaptive app launcher with working category navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAuthenticatedSession(page);
  await page.goto('./', { waitUntil: 'domcontentloaded' });

  await page.getByRole('button', { name: 'Thư viện' }).first().click();
  const section = page.locator('#modules');
  await expect(section).toBeVisible();

  const categories = section.getByRole('navigation', { name: 'Lọc theo nhóm nghiệp vụ' });
  await expect(categories.getByRole('button', { name: 'Tất cả' })).toHaveAttribute('aria-pressed', 'true');
  await expect(categories.getByRole('button')).toHaveCount(6);

  const apps = section.locator('.library-engine__app');
  await expect(apps).toHaveCount(9);
  await expect(apps.first().locator('.library-engine__icon')).toBeVisible();
  await expect(apps.first().locator('.library-engine__title')).toBeVisible();

  const columnCount = await section.locator('.library-engine__apps').evaluate((node) =>
    getComputedStyle(node).gridTemplateColumns.split(' ').filter(Boolean).length,
  );
  expect(columnCount, 'Mobile app launcher must use multiple adaptive columns').toBeGreaterThanOrEqual(2);

  await categories.getByRole('button', { name: 'Kiểm kê' }).click();
  await expect(apps).toHaveCount(2);
  await expect(categories.getByRole('button', { name: 'Kiểm kê' })).toHaveAttribute('aria-pressed', 'true');

  await section.getByRole('button', { name: 'Mở Kiểm kê' }).click();
  const dialog = page.getByRole('dialog', { name: 'Kiểm kê' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: /^Kiểm kê/ })).toBeVisible();
  await expect(dialog.getByRole('button', { name: /^Xuất file/ })).toBeVisible();
});
