import { expect, test } from '@playwright/test';
import { seedAuthenticatedSession } from './auth-fixtures';

async function openHub(page: import('@playwright/test').Page) {
  const trigger = page.getByRole('button', { name: 'Ứng dụng' }).first();
  await expect(trigger).toBeVisible();
  await trigger.click();
  const hub = page.getByRole('dialog', { name: 'Trung tâm ứng dụng' });
  await expect(hub).toBeVisible();
  return hub;
}

test('Application Hub opens from Home and launches a feature directly', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await seedAuthenticatedSession(page);
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();
  const hub = await openHub(page);
  await expect(hub.getByRole('textbox', { name: 'Tìm ứng dụng và tính năng' })).toBeVisible();
  await hub.getByRole('navigation', { name: 'Danh mục ứng dụng' }).getByRole('button', { name: /Kiểm kê/ }).click();
  const stocktakeApp = hub.locator('.shell-module-library__module').filter({ hasText: 'Kiểm kê' }).first();
  await expect(stocktakeApp).toBeVisible();
  await stocktakeApp.click();
  await expect(hub).toHaveCount(0);
  await expect(page.locator('.stocktake-page-shell')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Điều hướng kiểm kê' })).toBeVisible();
});

test('Application Hub is usable on mobile with category filtering, search and dismissal', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedAuthenticatedSession(page);
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  const hub = await openHub(page);
  await expect(hub.getByRole('navigation', { name: 'Danh mục ứng dụng' })).toBeVisible();
  const search = hub.getByRole('textbox', { name: 'Tìm ứng dụng và tính năng' });
  await search.fill('chuẩn hóa');
  await expect(hub.getByRole('button', { name: /Xuất file/ }).first()).toBeVisible();
  await expect(hub.locator('.shell-module-library__module')).toHaveCount(1);
  await search.fill('');
  await page.keyboard.press('Escape');
  await expect(hub).toHaveCount(0);
  await expect(page.locator('.home-main')).toBeVisible();
});
