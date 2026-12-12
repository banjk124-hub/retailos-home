import { expect, test } from '@playwright/test';

const fixture = '/tests/fixtures/hamper-presentation.html';

test('Hamper desktop separates product discovery, selected products and saved library', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(fixture);

  await expect(page.locator('.tet-hamper-builder__aside')).toBeVisible();
  await expect(page.locator('.tet-hamper-mobile-bar')).toBeHidden();

  const detailTrigger = page.getByRole('button', { name: 'Xem thông tin Bơ lạt Anchor 200G' });
  await detailTrigger.click();
  const detail = page.getByRole('dialog', { name: 'Bơ lạt Anchor 200G' });
  await expect(detail).toBeVisible();
  await expect(page.getByRole('button', { name: 'Đóng thông tin sản phẩm' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(detail).toHaveCount(0);
  await expect(detailTrigger).toBeFocused();

  await page.getByRole('button', { name: 'Thêm Bơ lạt Anchor 200G vào bộ quà' }).click();
  const line = page.locator('.tet-hamper-line');
  await expect(line).toContainText('Bơ lạt Anchor 200G');
  await expect(line).toContainText('103.500');

  await page.getByRole('button', { name: 'Danh sách bộ quà' }).click();
  await expect(page.getByRole('heading', { name: 'Những bộ quà đã lưu' })).toBeVisible();
  await expect(page.locator('.tet-hamper-draft-card')).toBeVisible();
  await expect(page.locator('.tet-hamper-library-card')).toContainText('Bộ quà gia đình');
  await page.locator('.tet-hamper-draft-card').click();
  await expect(page.getByRole('heading', { name: 'Tạo bộ quà mới' })).toBeVisible();
});

test('Hamper mobile uses a selected-products sheet and restores keyboard focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(fixture);

  await expect(page.locator('.tet-hamper-builder__aside')).toBeHidden();
  const mobileBar = page.locator('.tet-hamper-mobile-bar');
  await expect(mobileBar).toBeVisible();

  await page.getByRole('button', { name: 'Thêm Bơ lạt Anchor 200G vào bộ quà' }).click();
  const openCart = mobileBar.getByRole('button', { name: /Sản phẩm đã chọn/ });
  await openCart.click();
  const cart = page.getByRole('dialog', { name: 'Sản phẩm đã chọn' });
  await expect(cart).toBeVisible();
  await expect(page.getByRole('button', { name: 'Đóng danh sách sản phẩm' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(cart).toHaveCount(0);
  await expect(openCart).toBeFocused();
});


test('Hamper library archive action confirms intent, traps focus and removes the archived card', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(fixture);
  await page.getByRole('button', { name: 'Danh sách bộ quà' }).click();

  const archive = page.getByRole('button', { name: 'Xóa bộ quà Bộ quà gia đình' });
  await archive.click();
  const dialog = page.getByRole('alertdialog', { name: 'Xóa bộ quà khỏi thư viện?' });
  await expect(dialog).toBeVisible();
  const keepButton = page.getByRole('button', { name: 'Giữ lại' });
  await expect(keepButton).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(archive).toBeFocused();

  await archive.click();
  await page.getByRole('button', { name: 'Xóa khỏi thư viện' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.tet-hamper-library-card')).toHaveCount(0);
  await expect(page.getByText('Đã xóa bộ quà khỏi thư viện.')).toBeVisible();
});

test('Hamper sheet respects reduced-motion preference on exit', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(fixture);

  await page.getByRole('button', { name: 'Thêm Bơ lạt Anchor 200G vào bộ quà' }).click();
  const openCart = page.getByRole('button', { name: /Sản phẩm đã chọn/ });
  await openCart.click();
  const cart = page.getByRole('dialog', { name: 'Sản phẩm đã chọn' });
  await expect(cart).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(cart).toHaveCount(0);
  await expect(openCart).toBeFocused();
});


test('Hamper page and layout use shared top-to-bottom stagger tokens', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(fixture);
  const delays = await page.evaluate(() => {
    const root = document.querySelector('.tet-hamper-builder.motion-cascade');
    const layout = root?.querySelector(':scope > .tet-hamper-builder__layout');
    const readDelay = (element: Element | null | undefined) => element ? getComputedStyle(element).animationDelay : null;
    return {
      header: readDelay(root?.querySelector(':scope > .tet-hamper-builder__top')),
      layout: readDelay(layout),
      mobileBar: readDelay(root?.querySelector(':scope > .tet-hamper-mobile-bar')),
      main: readDelay(layout?.querySelector(':scope > .tet-hamper-builder__main')),
      aside: readDelay(layout?.querySelector(':scope > .tet-hamper-builder__aside')),
    };
  });
  expect(delays).toEqual({
    header: '0s',
    layout: '0.035s',
    mobileBar: '0.07s',
    main: '0s',
    aside: '0.02s',
  });
});
