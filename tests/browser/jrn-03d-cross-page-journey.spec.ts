import { expect, test } from '@playwright/test';

const auditSession = {
  name: 'Trương Dương',
  employeeCode: '20286233',
  department: 'FMCG',
  departmentId: 'fmcg',
  signedInAt: '2026-01-01T00:00:00.000Z',
};

async function expectTransitionSettled(page: import('@playwright/test').Page) {
  await expect(page.locator('.journey-page-host')).toHaveAttribute('data-journey-phase', 'idle');
  await expect(page.locator('.journey-page-surface--incoming, .journey-page-surface--outgoing')).toHaveCount(0);
}

function cssTimeToMilliseconds(value: string) {
  const first = value.split(',')[0].trim();
  const amount = Number.parseFloat(first);
  return first.endsWith('ms') ? amount : amount * 1000;
}

async function waitForStableWindowScroll(page: import('@playwright/test').Page) {
  return page.evaluate(() => new Promise<number>((resolve) => {
    let previous = window.scrollY;
    let stableFrames = 0;
    let samples = 0;
    const sample = () => {
      const current = window.scrollY;
      samples += 1;
      stableFrames = Math.abs(current - previous) <= 0.5 ? stableFrames + 1 : 0;
      previous = current;
      if (stableFrames >= 3 || samples >= 180) resolve(current);
      else window.requestAnimationFrame(sample);
    };
    window.requestAnimationFrame(sample);
  }));
}

async function expectFeatureLibraryShortcut(page: import('@playwright/test').Page) {
  const trigger = page.getByRole('button', { name: 'Mở thư viện nghiệp vụ' });
  await expect(trigger).toBeVisible();
  await trigger.click();
  await expect(page.getByRole('dialog', { name: 'Thư viện nghiệp vụ' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Thư viện nghiệp vụ' })).toHaveCount(0);
}

async function openStocktakeFromHome(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: /^thư viện$/i }).first().click();
  const library = page.getByRole('button', { name: /mở thư viện kiểm kê/i }).first();
  await expect(library).toBeVisible();
  await library.click({ force: true });
  const launch = page.getByRole('button', { name: /^kiểm kê/i }).first();
  await expect(launch).toBeVisible();
  // The launcher captures HomeReturnContext at dispatch time. Read the actual
  // scroll position immediately before that action, not before Home navigation.
  const homeScrollY = await waitForStableWindowScroll(page);
  await launch.click();
  await expect(page.locator('.stocktake-page-shell')).toBeVisible();
  const navigation = page.getByRole('navigation', { name: 'Điều hướng kiểm kê' });
  await expect(navigation).toBeVisible();
  await expectTransitionSettled(page);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expectFeatureLibraryShortcut(page);
  return { navigation, homeScrollY };
}

async function openImportFromHome(page: import('@playwright/test').Page) {
  await page.getByRole('button', { name: /^thư viện$/i }).first().click();
  const library = page.getByRole('button', { name: /mở thư viện kiểm kê/i }).first();
  await expect(library).toBeVisible();
  await library.click({ force: true });
  const launch = page.getByRole('button', { name: /^xuất file/i }).first();
  await expect(launch).toBeVisible();
  const homeScrollY = await page.evaluate(() => window.scrollY);
  await launch.click();
  await expect(page.locator('.stocktake-import-page-shell')).toBeVisible();
  const navigation = page.getByRole('navigation', { name: 'Điều hướng xuất file kiểm kê' });
  await expect(navigation).toBeVisible();
  await expectTransitionSettled(page);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expectFeatureLibraryShortcut(page);
  return { navigation, homeScrollY };
}

async function expectHomeRestored(page: import('@playwright/test').Page, expectedScrollY: number, expectedSearch?: string) {
  await expect(page.locator('.stocktake-page-shell, .stocktake-import-page-shell')).toHaveCount(0);
  await expect(page.locator('.home-main')).toBeVisible();
  await expect(page.getByRole('button', { name: /^thư viện$/i }).first()).toBeVisible();
  if (expectedSearch !== undefined) {
    await expect(page.getByRole('textbox', { name: 'Tìm công cụ' })).toHaveValue(expectedSearch);
  }
  await expect.poll(async () => Math.abs(await page.evaluate(() => window.scrollY) - expectedScrollY)).toBeLessThanOrEqual(3);
}

test('JRN-03D-C integrates Home, Stocktake, Import, Shell owner handoff and persisted Stocktake recovery', async ({ page }) => {
  const pageErrors: string[] = [];
  const failedRequests: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('requestfailed', (request) => failedRequests.push(
    request.url() + ' :: ' + (request.failure()?.errorText || 'failed'),
  ));

  // Short desktop height creates a real document scroll range so the test can
  // exercise HomeReturnContext restoration instead of assuming a 900px viewport scrolls.
  // Reduced Motion makes the Library anchor immediate; full-motion scroll behavior is
  // covered independently by the Desktop Library anchor test.
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript((session) => {
    localStorage.setItem('retailos.session.v2', JSON.stringify(session));
  }, auditSession);
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.retailos-interface')).toBeVisible();
  await expect(page.locator('[data-retailos-platform="desktop"]')).toHaveCount(1);

  // Capture a non-default Home section and search state before the first Page push.
  await page.getByRole('button', { name: /^thư viện$/i }).first().click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  const homeSearch = page.getByRole('textbox', { name: 'Tìm công cụ' });
  await expect(homeSearch).toBeVisible();
  await homeSearch.fill('Kiểm kê');

  // Home -> Stocktake. Create feature-owned data, leave safely, then remount and recover it.
  const firstStocktake = await openStocktakeFromHome(page);
  await page.locator('#stocktake-zone').fill('AT77');
  await page.getByRole('button', { name: 'Bắt đầu vùng' }).click();
  await expect(page.getByRole('heading', { name: 'Quét hàng hóa' })).toBeVisible();
  await page.locator('#stocktake-barcode').fill('8936000000777');
  await page.locator('#stocktake-quantity').fill('2');
  await page.getByRole('button', { name: 'Lưu số lượng' }).click();
  await expect(page.locator('.stocktake-recent-entry')).toContainText('8936000000777');

  await firstStocktake.navigation.getByRole('button', { name: 'Trang chủ' }).click();
  await expectHomeRestored(page, firstStocktake.homeScrollY, 'Kiểm kê');
  await expect(page.getByRole('navigation', { name: 'Điều hướng kiểm kê' })).toHaveCount(0);

  // Re-enter Stocktake: the Page remount must recover the zone and row from its own store.
  const secondStocktake = await openStocktakeFromHome(page);
  await expect(page.getByRole('button', { name: /^AT77\b/ })).toBeVisible();
  await page.getByRole('button', { name: /^AT77\b/ }).click();
  await expect(page.getByRole('heading', { name: 'Quét hàng hóa' })).toBeVisible();
  await expect(page.locator('.stocktake-recent-entry')).toContainText('8936000000777');
  await expect(secondStocktake.navigation).toBeVisible();

  // Stocktake -> Home -> Import. The Shell must replace, not retain, Page-owned navigation.
  await secondStocktake.navigation.getByRole('button', { name: 'Trang chủ' }).click();
  await expectHomeRestored(page, secondStocktake.homeScrollY, 'Kiểm kê');
  const importPage = await openImportFromHome(page);
  await expect(page.getByRole('navigation', { name: 'Điều hướng kiểm kê' })).toHaveCount(0);
  await expect(importPage.navigation.getByRole('button', { name: 'Xuất file' })).toBeVisible();
  await expect(importPage.navigation.getByRole('button', { name: 'Trang chủ' })).toBeVisible();

  // Import -> Home: the final owner cleanup must restore Home navigation without stale callbacks.
  await importPage.navigation.getByRole('button', { name: 'Trang chủ' }).click();
  await expectHomeRestored(page, importPage.homeScrollY, 'Kiểm kê');
  await expect(page.getByRole('navigation', { name: 'Điều hướng xuất file kiểm kê' })).toHaveCount(0);
  await expect(page.locator('.desktop-shell-navigation')).toBeVisible();

  expect(pageErrors, 'cross-Page flow must not throw browser errors').toEqual([]);
  expect(failedRequests, 'cross-Page flow must not fail resource requests').toEqual([]);
});

test('Desktop Home Library anchor keeps Home scroll behavior; feature Pages retain Library flyout; Dock spans viewport', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.addInitScript((session) => {
    localStorage.setItem('retailos.session.v2', JSON.stringify(session));
  }, auditSession);
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-retailos-platform="desktop"]')).toHaveCount(1);
  await expect(page.locator('.home-main')).toBeVisible();

  const dock = page.getByRole('navigation', { name: 'Điều hướng chính' });
  await expect(dock).toBeVisible();
  const bounds = await dock.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBe(0);
  expect(bounds!.y).toBe(0);
  expect(bounds!.height).toBeGreaterThanOrEqual(799);

  const moduleButton = dock.getByRole('button', { name: 'Thư viện' });
  await expect(moduleButton).toBeVisible();
  await expect(dock.getByRole('button', { name: 'Mở thư viện nghiệp vụ' })).toHaveCount(0);
  await moduleButton.click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  await expect(page.locator('#modules')).toBeVisible();
});


test('JRN-05C coordinates forward/back Page motion and preserves a reduced-motion handoff', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.addInitScript((session) => {
    localStorage.setItem('retailos.session.v2', JSON.stringify(session));
  }, auditSession);
  await page.addInitScript(() => {
    const target = window as Window & { __journeyAnimations?: Array<{
      name: string; duration: string; role: string | null; direction: string | null; zIndex: string; pseudo: string; scrollY: number; filterSamples: string[]; opacitySamples: number[]; translateXSamples: number[];
    }> };
    target.__journeyAnimations = [];
    document.addEventListener('animationstart', (event) => {
      if (!event.animationName.startsWith('journey-page-')) return;
      const element = event.target;
      if (!(element instanceof HTMLElement)) return;
      const record = {
        name: event.animationName,
        duration: getComputedStyle(element).animationDuration,
        role: element.dataset.journeyRole ?? null,
        direction: element.dataset.transitionDirection ?? null,
        zIndex: getComputedStyle(element).zIndex,
        pseudo: event.pseudoElement,
        scrollY: window.scrollY,
        filterSamples: [] as string[],
        opacitySamples: [] as number[],
        translateXSamples: [] as number[],
      };
      target.__journeyAnimations?.push(record);
      const sampleDeadline = performance.now()
        + Number.parseFloat(record.duration) * (record.duration.includes('ms') ? 1 : 1000)
        + 80;
      const sampleFilter = () => {
        if (!element.isConnected) return;
        const style = getComputedStyle(element);
        const filter = style.filter;
        if (filter !== 'none' && filter !== 'blur(0px)') record.filterSamples.push(filter);
        const opacity = Number.parseFloat(style.opacity);
        if (opacity < 0.99) record.opacitySamples.push(opacity);
        const matrix = new DOMMatrixReadOnly(style.transform);
        record.translateXSamples.push(matrix.m41);
        // Do not gate sampling on playState at animationstart: CSS animations can still be pending
        // when the event fires. Keep sampling through the declared duration and its final settle frame.
        if (performance.now() < sampleDeadline) requestAnimationFrame(sampleFilter);
      };
      sampleFilter();
    });
  });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();

  const opened = await openStocktakeFromHome(page);
  await expectTransitionSettled(page);
  await expect(page.locator('.stocktake-page-shell')).toBeVisible();
  await opened.navigation.getByRole('button', { name: 'Trang chủ' }).click();
  await expectHomeRestored(page, opened.homeScrollY);
  await expectTransitionSettled(page);

  const fullMotion = await page.evaluate(() => (window as Window & {
    __journeyAnimations?: Array<{ name: string; duration: string; role: string | null; direction: string | null; zIndex: string; pseudo: string; scrollY: number; filterSamples: string[]; opacitySamples: number[]; translateXSamples: number[] }>
  }).__journeyAnimations ?? []);
  expect(fullMotion.map((entry) => entry.name)).toContain('journey-page-enter-forward');
  expect(fullMotion.map((entry) => entry.name)).toContain('journey-page-exit-forward');
  expect(fullMotion.map((entry) => entry.name)).toContain('journey-page-enter-back');
  expect(fullMotion.map((entry) => entry.name)).toContain('journey-page-exit-back');
  const forwardIncoming = fullMotion.find((entry) => entry.name === 'journey-page-enter-forward');
  const forwardOutgoing = fullMotion.find((entry) => entry.name === 'journey-page-exit-forward');
  const backIncoming = fullMotion.find((entry) => entry.name === 'journey-page-enter-back');
  const backOutgoing = fullMotion.find((entry) => entry.name === 'journey-page-exit-back');
  expect(forwardIncoming?.zIndex).toBe('2');
  expect(forwardIncoming?.scrollY, 'Home → Feature must normalize scroll before the first motion frame').toBe(0);
  expect(forwardOutgoing?.zIndex).toBe('1');
  expect(backIncoming?.zIndex).toBe('1');
  expect(backOutgoing?.zIndex).toBe('2');
  expect(backIncoming?.role).toBe('incoming');
  expect(backOutgoing?.role).toBe('outgoing');
  expect(backIncoming?.direction).toBe('back');
  expect(backOutgoing?.direction).toBe('back');
  expect(forwardIncoming?.duration).toBe(forwardOutgoing?.duration);
  expect(backIncoming?.duration).toBe(backOutgoing?.duration);
  expect(forwardIncoming?.filterSamples.some((value) => value.includes('blur('))).toBeTruthy();
  expect(forwardOutgoing?.filterSamples.some((value) => value.includes('blur('))).toBeTruthy();
  // Both directions are full-width paired pans and exact spatial inverses.
  expect(forwardIncoming?.translateXSamples.some((value) => value > 1)).toBeTruthy();
  expect(forwardOutgoing?.translateXSamples.some((value) => value < -1)).toBeTruthy();
  expect(backIncoming?.translateXSamples.some((value) => value < -1)).toBeTruthy();
  expect(backOutgoing?.translateXSamples.some((value) => value > 1)).toBeTruthy();
  // Both directions keep the existing paired pan with bounded blur/fade; Page geometry remains unscaled.
  for (const surface of [forwardIncoming, forwardOutgoing, backIncoming, backOutgoing]) {
    expect(surface?.filterSamples.some((value) => value.includes('blur('))).toBeTruthy();
    expect(surface?.opacitySamples.some((value) => value < 0.99)).toBeTruthy();
    expect(Number.parseFloat(surface?.duration ?? '0')).toBeCloseTo(0.4, 2);
    expect(surface?.filterSamples, 'Page surfaces must not animate full-surface blur').toHaveLength(0);
  }

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: /^thư viện$/i }).first().click();
  const library = page.getByRole('button', { name: /mở thư viện kiểm kê/i }).first();
  await expect(library).toBeVisible();
  await library.click({ force: true });
  const launch = page.getByRole('button', { name: /^kiểm kê/i }).first();
  await expect(launch).toBeVisible();
  await launch.click();
  await expect(page.locator('.stocktake-page-shell')).toBeVisible();
  await expectTransitionSettled(page);

  const allMotion = await page.evaluate(() => (window as Window & {
    __journeyAnimations?: Array<{ name: string; duration: string }>;
  }).__journeyAnimations ?? []);
  const reducedMotion = allMotion.filter((entry) => entry.name === 'journey-page-enter-none' || entry.name === 'journey-page-exit-none');
  expect(reducedMotion.map((entry) => entry.name)).toContain('journey-page-enter-none');
  expect(reducedMotion.map((entry) => entry.name)).toContain('journey-page-exit-none');
  expect(reducedMotion.every((entry) => Number.parseFloat(entry.duration) > 0
    && Number.parseFloat(entry.duration) <= 0.23)).toBeTruthy();
  expect(reducedMotion.every((entry) => !('filterSamples' in entry)
    || !(entry as { filterSamples: string[] }).filterSamples.some((value) => value.includes('blur(')))).toBeTruthy();
  expect(pageErrors, 'Page lifecycle transitions must not throw browser errors').toEqual([]);
});


test('JRN-05C aborts a failed lazy Page load and keeps the source Page usable', async ({ browser }) => {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const page = await context.newPage();
  try {
    const pageErrors: string[] = [];
    let stocktakeChunkAborted = false;
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.setViewportSize({ width: 1440, height: 700 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript((session) => {
      localStorage.setItem('retailos.session.v2', JSON.stringify(session));
    }, auditSession);
    await page.route('**/assets/StocktakePage-*.js', async (route) => {
      stocktakeChunkAborted = true;
      await route.abort('failed');
    });
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.home-main')).toBeVisible();
    await page.evaluate(() => window.scrollTo({ top: 420, behavior: 'auto' }));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

    await page.getByRole('button', { name: /^thư viện$/i }).first().click();
    const library = page.getByRole('button', { name: /mở thư viện kiểm kê/i }).first();
    await expect(library).toBeVisible();
    await library.click({ force: true });
    const launch = page.getByRole('button', { name: /^kiểm kê/i }).first();
    await expect(launch).toBeVisible();
    const sourceHomeScrollY = await waitForStableWindowScroll(page);
    expect(sourceHomeScrollY).toBeGreaterThan(0);
    await launch.click();

    await expect.poll(() => stocktakeChunkAborted).toBe(true);
    await expect(page.locator('.journey-page-transition-error')).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('.journey-page-host')).toHaveAttribute('data-journey-phase', 'idle');
    await expect(page.locator('.home-main')).toBeVisible();
    await expect(page.locator('.stocktake-page-shell')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(sourceHomeScrollY);
    await expect(page.getByRole('button', { name: /^thư viện$/i }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Đóng thông báo' }).click();
    await expect(page.locator('.home-main')).toBeVisible();
    expect(pageErrors, 'lazy Page failure must be handled by the Page boundary').toEqual([]);
  } finally {
    await context.close();
  }
});

test('JRN-05C Feature-to-Feature push stages Shell navigation and starts each Feature at the top', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 700 });
  await page.addInitScript((session) => {
    localStorage.setItem('retailos.session.v2', JSON.stringify(session));
  }, auditSession);
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();

  const stocktake = await openStocktakeFromHome(page);
  await page.locator('#stocktake-zone').fill('AT08');
  await page.getByRole('button', { name: 'Bắt đầu vùng' }).click();
  await expect(page.getByRole('heading', { name: 'Quét hàng hóa' })).toBeVisible();
  await page.locator('#stocktake-barcode').fill('8936000000505');
  await page.locator('#stocktake-quantity').fill('3');
  await page.getByRole('button', { name: 'Lưu số lượng' }).click();
  await expect(page.locator('.stocktake-recent-entry')).toContainText('8936000000505');

  await page.evaluate(() => window.scrollTo({ top: 320, behavior: 'auto' }));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Mở thư viện nghiệp vụ' }).click();
  const featureLibrary = page.getByRole('dialog', { name: 'Thư viện nghiệp vụ' });
  await expect(featureLibrary).toBeVisible();
  await featureLibrary.getByRole('button', { name: /Xuất file/ }).click();

  await expect(page.locator('.stocktake-import-page-shell')).toBeVisible();
  const importNavigation = page.getByRole('navigation', { name: 'Điều hướng xuất file kiểm kê' });
  await expect(importNavigation).toBeVisible();
  await expectTransitionSettled(page);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);

  // "Trang chủ" has the same destination contract on Desktop and Mobile: return to Home.
  await importNavigation.getByRole('button', { name: 'Trang chủ' }).click();
  await expectHomeRestored(page, stocktake.homeScrollY);
  await expectTransitionSettled(page);

  // Reopening Stocktake remounts its Page; feature-owned data must remain recoverable.
  const returnedStocktake = await openStocktakeFromHome(page);
  await expect(page.getByRole('button', { name: /^AT08\b/ })).toBeVisible();
  await page.getByRole('button', { name: /^AT08\b/ }).click();
  await expect(page.locator('.stocktake-recent-entry')).toContainText('8936000000505');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(returnedStocktake.navigation).toBeVisible();
  expect(pageErrors, 'Feature-to-Feature lifecycle must not throw browser errors').toEqual([]);
});

test('Desktop Shell navigation stays fixed and cross-fades its Page-owned model without joining Page pan', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript((session) => {
    localStorage.setItem('retailos.session.v2', JSON.stringify(session));
  }, auditSession);
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  const homeNavigation = page.locator('.desktop-shell-navigation');
  await expect(homeNavigation).toBeVisible();
  const initialBounds = await homeNavigation.boundingBox();
  expect(initialBounds?.x).toBe(0);

  await page.getByRole('button', { name: /^thư viện$/i }).first().click();
  const launch = page.getByRole('button', { name: /mở thư viện kiểm kê/i }).first();
  await expect(launch).toBeVisible();
  await launch.click({ force: true });
  const stocktakeLaunch = page.getByRole('button', { name: /^kiểm kê/i }).first();
  await expect(stocktakeLaunch).toBeVisible();
  await stocktakeLaunch.click();

  await expect.poll(() => page.locator('[data-shell-navigation-role="exit"]').count()).toBe(1);
  const incomingLayer = page.locator('[data-shell-navigation-role="enter"]');
  await expect(incomingLayer).toHaveCount(1);
  const enterDelay = await incomingLayer.evaluate((element) => getComputedStyle(element).animationDelay);
  expect(cssTimeToMilliseconds(enterDelay)).toBeCloseTo(87, 1);
  const desktopPageTiming = await page.locator('.journey-page-surface--incoming').evaluate((element) => ({
    duration: getComputedStyle(element).animationDuration,
    delay: getComputedStyle(element).animationDelay,
  }));
  expect(cssTimeToMilliseconds(desktopPageTiming.duration)).toBeCloseTo(283, 1);
  expect(cssTimeToMilliseconds(desktopPageTiming.delay)).toBeCloseTo(87, 1);

  const incomingNavigation = incomingLayer.locator('.desktop-shell-navigation');
  await expect(incomingNavigation).toBeVisible();
  const incomingBounds = await incomingNavigation.boundingBox();
  expect(incomingBounds?.x).toBe(initialBounds?.x);
  expect(incomingBounds?.y).toBe(initialBounds?.y);
  await expect(page.locator('.journey-page-host')).toHaveAttribute('data-journey-phase', 'idle');
  await expect(page.locator('[data-shell-navigation-role="stable"] .desktop-shell-navigation')).toBeVisible();
  const finalBounds = await page.locator('.desktop-shell-navigation').boundingBox();
  expect(finalBounds?.x).toBe(initialBounds?.x);
  expect(finalBounds?.y).toBe(initialBounds?.y);
  expect(errors).toEqual([]);
});

