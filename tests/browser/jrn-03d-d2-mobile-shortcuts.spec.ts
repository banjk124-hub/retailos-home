import { expect, test } from '@playwright/test';
import { seedAuthenticatedSession } from './auth-fixtures';

async function emulateMobilePlatform(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    const originalMatchMedia = window.matchMedia.bind(window);
    const forcedMatches: Record<string, boolean> = {
      '(pointer: fine)': false,
      '(hover: hover)': false,
      '(pointer: coarse)': true,
    };
    window.matchMedia = ((query: string) => {
      const media = originalMatchMedia(query);
      if (!(query in forcedMatches)) return media;
      return new Proxy(media, {
        get(target, property) {
          if (property === 'matches') return forcedMatches[query];
          const value = Reflect.get(target, property, target);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      }) as MediaQueryList;
    }) as typeof window.matchMedia;
    Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, get: () => 5 });
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      get: () => 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36',
    });
    Object.defineProperty(window.screen, 'width', { configurable: true, get: () => 390 });
    Object.defineProperty(window.screen, 'height', { configurable: true, get: () => 844 });
  });
}

async function waitForActivePage(page: import('@playwright/test').Page, selector: string) {
  const host = page.locator('.journey-page-host');
  await expect(page.locator('.journey-page-surface--active').locator(selector)).toBeVisible();
  await expect(host).toHaveAttribute('data-journey-phase', 'idle');
}

async function openStocktakeFromHome(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: /^module$/i }).first().click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  const homeLibraryTrigger = page.getByRole('button', { name: /mở thư viện kiểm kê/i }).first();
  await homeLibraryTrigger.click();
  const homeLibrary = page.locator('.app-library-modal');
  await expect(homeLibrary, 'Home group selection must open its module dialog').toBeVisible();
  await homeLibrary.getByRole('button', { name: /kiểm kê/i }).first().click();
  await expect(page.locator('.stocktake-page-shell')).toBeVisible();
  await waitForActivePage(page, '.stocktake-page-shell');
}

test('JRN-03D-D2 provides independent global shortcuts on Mobile Feature Pages and preserves Home navigation', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await emulateMobilePlatform(page);
  await seedAuthenticatedSession(page);
  await page.addInitScript(() => {
    type Sample = {
      phase: 'start' | 'end';
      name: string;
      role: string | null;
      scrollY: number;
      surfaceRight: number;
      hostLeft: number;
      overflow: string;
    };
    (window as Window & { __journeyTransitionSamples?: Sample[] }).__journeyTransitionSamples = [];
    const record = (event: Event, phase: Sample['phase']) => {
      if (!(event instanceof AnimationEvent) || !event.animationName.startsWith('journey-page-')) return;
      const surface = event.target;
      if (!(surface instanceof HTMLElement)) return;
      const host = surface.closest('.journey-page-host');
      if (!(host instanceof HTMLElement)) return;
      const surfaceRect = surface.getBoundingClientRect();
      const hostRect = host.getBoundingClientRect();
      const sample: Sample = {
        phase,
        name: event.animationName,
        role: surface.dataset.journeyRole ?? null,
        scrollY: window.scrollY,
        surfaceRight: surfaceRect.right,
        hostLeft: hostRect.left,
        overflow: getComputedStyle(host).overflow,
      };
      (window as Window & { __journeyTransitionSamples?: Sample[] }).__journeyTransitionSamples?.push(sample);
    };
    document.addEventListener('animationstart', (event) => record(event, 'start'), true);
    document.addEventListener('animationend', (event) => record(event, 'end'), true);
  });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();

  await openStocktakeFromHome(page);
  const transitionSamples = await page.evaluate(() => (window as Window & {
    __journeyTransitionSamples?: Array<{
      phase: 'start' | 'end'; name: string; role: string | null; scrollY: number;
      surfaceRight: number; hostLeft: number; overflow: string;
    }>;
  }).__journeyTransitionSamples ?? []);
  const incomingForwardStart = transitionSamples.find((sample) =>
    sample.phase === 'start' && sample.name === 'journey-page-enter-forward');
  const outgoingForwardEnd = transitionSamples.find((sample) =>
    sample.phase === 'end' && sample.name === 'journey-page-exit-forward');
  expect(incomingForwardStart?.scrollY, 'Feature Page must start its pan after viewport normalization').toBe(0);
  expect(outgoingForwardEnd?.role).toBe('outgoing');
  expect(outgoingForwardEnd!.surfaceRight).toBeLessThanOrEqual(outgoingForwardEnd!.hostLeft + 1);
  expect(incomingForwardStart?.overflow).toBe('clip');
  const shortcuts = page.getByRole('navigation', { name: 'Lối tắt chức năng' });
  await expect(shortcuts).toBeVisible();
  const featureBottomReserve = await page.locator('.stocktake-page-shell').evaluate((node) => getComputedStyle(node).paddingBottom);
  expect(parseFloat(featureBottomReserve), 'Feature Page reserves space for persistent Shell shortcuts').toBeGreaterThanOrEqual(82);
  await page.evaluate(() => window.scrollTo(0, 0));
  const stocktakeFooterBottom = await page.locator('.stocktake-footer').evaluate((node) => node.getBoundingClientRect().bottom);
  const shortcutsTop = (await shortcuts.boundingBox())?.y ?? 0;
  expect(stocktakeFooterBottom, 'Stocktake final content remains above persistent Feature shortcuts').toBeLessThanOrEqual(shortcutsTop - 4);
  const shortcutsNode = await shortcuts.elementHandle();
  await expect(shortcuts.getByRole('button', { name: 'Về trang chủ' })).toBeVisible();
  await expect(shortcuts.getByRole('button', { name: 'Mở thư viện nghiệp vụ' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Điều hướng kiểm kê' })).toHaveCount(0);
  await expect(page.locator('.mobile-shell-navigation .liquid-dock')).toHaveCount(0);

  // Open the Shell-owned Module Library from a Feature Page and launch another module.
  await shortcuts.getByRole('button', { name: 'Mở thư viện nghiệp vụ' }).click();
  const library = page.getByRole('dialog', { name: 'Thư viện nghiệp vụ' });
  await expect(library).toBeVisible();
  await library.getByRole('button', { name: /kiểm kê/i }).first().click();
  await library.getByRole('button', { name: /^02 Xuất file/i }).click();
  await expect(page.locator('.stocktake-import-page-shell')).toBeVisible();
  await expect(page.locator('[data-shell-navigation-role="stable"]')).toHaveCount(1);
  await waitForActivePage(page, '.stocktake-import-page-shell');
  const shortcutsStayedMounted = await page.locator('.feature-mobile-shortcuts').evaluate((element, original) => element === original, shortcutsNode);
  expect(shortcutsStayedMounted, 'Feature-to-Feature navigation must retain the same Shell shortcut DOM node').toBe(true);
  await expect(page.getByRole('navigation', { name: 'Lối tắt chức năng' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Điều hướng xuất file kiểm kê' })).toHaveCount(0);

  // Wait for the Import coordinator to finish its initial history read before requesting exit.
  await page.getByRole('button', { name: 'Lịch sử' }).click();
  await expect(page.getByText('Chưa có lịch sử xuất file.')).toBeVisible();
  await page.getByRole('button', { name: 'Quay lại' }).click();

  // Home shortcut must respect the Journey controller and restore Home's own dock.
  await page.getByRole('navigation', { name: 'Lối tắt chức năng' })
    .getByRole('button', { name: 'Về trang chủ' }).click();
  await expect.poll(() => page.locator('[data-shell-navigation-role="exit"]').count()).toBe(1);
  await expect(page.locator('[data-shell-navigation-role="enter"]')).toHaveCount(1);
  await expect(page.locator('.home-main')).toBeVisible();
  await waitForActivePage(page, '.home-main');
  await expect(page.getByRole('navigation', { name: 'Điều hướng chính' })).toBeVisible();
  await expect(page.locator('.feature-mobile-shortcuts')).toHaveCount(0);

  expect(errors, 'Mobile shortcut flow must not throw browser errors').toEqual([]);
});

test('JRN-03D-D3 Shell Module Library provides grouped navigation, search and accessible dismissal', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await emulateMobilePlatform(page);
  await seedAuthenticatedSession(page);
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await openStocktakeFromHome(page);

  const trigger = page.getByRole('navigation', { name: 'Lối tắt chức năng' })
    .getByRole('button', { name: 'Mở thư viện nghiệp vụ' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Thư viện nghiệp vụ' });
  await expect(dialog).toBeVisible();
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
  await expect(dialog.getByRole('button', { name: /kiểm kê/i }).first()).toHaveAttribute('aria-pressed', 'true');

  const search = dialog.getByRole('textbox', { name: 'Tìm chức năng trong nhóm' });
  await search.fill('chuẩn hóa');
  await expect(dialog.getByRole('button', { name: /^02 Xuất file/i })).toBeVisible();
  await expect(dialog.locator('.shell-module-library__module')).toHaveCount(1);
  await search.fill('');
  await dialog.getByRole('button', { name: /kiểm soát hàng hóa/i }).click();
  await expect(dialog.getByRole('heading', { name: 'Kiểm soát hàng hóa' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
  await expect(trigger).toBeFocused();
  expect(errors, 'Shell Module Library must not throw browser errors').toEqual([]);
});
