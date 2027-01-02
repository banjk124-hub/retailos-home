import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { authTestProfiles, seedAuthenticatedSession } from './auth-fixtures';

async function seedHamperFixture(page: import('@playwright/test').Page, productCount = 2, stockOverrides: { primary?: string; secondary?: string; legacyCollectionState?: boolean } = {}) {
  return page.evaluate(async ({ userId, productCount, stockOverrides }) => {
    const releaseId = 'hmp-phase2b-fixture-r1';
    const snapshotDate = '2026-12-19';
    const cachedAt = '2026-12-19T08:00:00.000Z';
    const seasonalModuleUrl = '/src/features/seasonal/data/seasonalCatalogCache.ts';
    const displayModuleUrl = '/src/features/seasonal/hamper/displayHamperData.ts';
    const seasonal = await import(/* @vite-ignore */ seasonalModuleUrl);
    const fixtureRows = [
      ['FIXTURE', '00012345', 'HMP PHASE 2B PRODUCT', '8931234567890', stockOverrides.primary ?? '12', '100000', '2026-12-19', Array.from({ length: 14 }, (_, index) => 'THÔNG TIN SẢN PHẨM ' + (index + 1) + ': Quy cách, định danh, nhà cung cấp, nguồn cập nhật và ghi chú nghiệp vụ dùng để kiểm tra vùng cuộn dài trong Product Detail.').join('\\n\\n'), '', '', 'SPOT: 80.000'],
      ['FIXTURE', '00012346', 'HMP PHASE 2B SECOND PRODUCT', '8931234567891', stockOverrides.secondary ?? '7', '50000', '2026-12-19', 'Second fixture row for search and result geometry', '', '', 'THƯỜNG: 50.000'],
    ];
    for (let index = 3; index <= productCount; index += 1) {
      const suffix = String(index).padStart(5, '0');
      if (index === 3) {
        fixtureRows.push(['FIXTURE', '00012347', 'HMP PHASE 2B PRODUCT SPECIAL OFFER', '8931234567892', '12', '25000', '2026-12-19', 'Conditional promotion fixture', '', '', 'CTKM\nMUA 2 TẶNG 1']);
      } else {
        fixtureRows.push(['FIXTURE', '000' + suffix, 'HMP PHASE 2B PRODUCT ' + index, '89312345' + String(index).padStart(5, '0'), '5', '25000', '2026-12-19', 'Long search scroll fixture product ' + index, '', '', 'THƯỜNG: 25.000']);
      }
    }
    const sourceRows = seasonal.parseSeasonalCatalogRows([
      ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'],
      ...fixtureRows,
    ]);
    await seasonal.commitSeasonalCatalogCache({
      source: {
        moduleId: 'dataset:ton-gia',
        datasetId: 'ton-gia',
        releaseId,
        snapshotDate,
        cachedAt,
        commitId: 'hmp-phase2b-fixture-commit-r1',
        schemaVersion: '1',
        data: { fixture: 'hamper-phase2b' },
      },
      products: sourceRows,
    });

    const display = await import(/* @vite-ignore */ displayModuleUrl);
    const resolvedUserId = await display.getDisplayWorkingScopeId();
    if (resolvedUserId !== userId) throw new Error('Supabase auth fixture did not resolve the expected local Working State scope.');
    await display.reconcileDisplayCatalog();
    const catalog = await display.getDisplayCatalogSnapshot();
    if (!catalog || catalog.meta.sourceReleaseId !== releaseId || catalog.products.length !== productCount) {
      throw new Error('Seeded Display catalog failed read-back verification.');
    }
    const product = catalog.products.find((row: { goldcode: string }) => row.goldcode === '00012345');
    if (!product) throw new Error('Seeded Hamper fixture product is missing.');

    // Each Playwright case owns a clean local session namespace. Clear stale
    // active writer leases from the preceding case before seeding this fixture.
    await display.clearDisplayWorkingState(userId);
    const now = '2026-12-19T08:05:00.000Z';
    const sessionId = 'hmp-phase2b-interrupted-session';
    await display.saveDisplayActiveWorkingState({
      userId,
      sessionId,
      createdAt: now,
      updatedAt: now,
      sourceReleaseId: releaseId,
      sourceSnapshotDate: snapshotDate,
      lines: [{
        rowId: product.rowId,
        name: product.name,
        goldcode: product.goldcode,
        barcode: product.barcode,
        quantity: 1,
        appliedUnitPrice: product.displayPrice.effectiveUnitPrice,
        regularUnitPrice: product.displayPrice.regularUnitPrice,
        discountPercentage: product.displayPrice.discountPercentage,
        rawDisplayPrice: product.displayPrice.raw,
        promotionNote: product.displayPrice.promotionNote,
        pricePresentation: product.displayPrice.presentation,
        sourceFingerprint: product.sourceFingerprint,
        stockAtSelection: product.stock,
        ...(stockOverrides.legacyCollectionState ? { collectionState: 'needs-resolution' as const } : {}),
        sourceMissing: false,
      }],
    });
    const active = await display.readDisplayActiveWorkingState(userId);
    if (!active || active.sessionId !== sessionId || active.lines.length !== 1) {
      throw new Error('Seeded local Working State failed read-back verification.');
    }
    return {
      releaseId,
      snapshotDate,
      sessionId,
      rowId: product.rowId,
      productName: product.name,
      userId,
      price: product.displayPrice.effectiveUnitPrice,
    };
  }, { userId: authTestProfiles.owner.userId, productCount, stockOverrides });
}

async function settleBasketMotion(page: import('@playwright/test').Page) {
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await page.locator('.display-hamper-basket').evaluate(async (element) => {
    const transitions = element.getAnimations({ subtree: true }).filter((animation) => {
      const timing = animation.effect?.getComputedTiming();
      return animation.playState === 'running'
        && Boolean(timing)
        && Number.isFinite(timing?.endTime)
        && (timing?.endTime ?? 0) < 1_500;
    });
    await Promise.all(transitions.map((animation) => animation.finished.catch(() => undefined)));
  });
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
}




async function settleDisclosureLayout(disclosure: import('@playwright/test').Locator) {
  await disclosure.evaluate(async (element) => {
    // details::details-content may animate intrinsic block-size independently
    // of the summary. Wait until its rendered geometry is stable before testing
    // the parent Detail exit, otherwise the screenshot mixes two transitions.
    let previous = -1;
    let stableFrames = 0;
    for (let frame = 0; frame < 90 && stableFrames < 4; frame += 1) {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const height = element.getBoundingClientRect().height;
      if (Math.abs(height - previous) < 0.5) stableFrames += 1;
      else stableFrames = 0;
      previous = height;
    }
    if (stableFrames < 4) throw new Error('Hamper Detail disclosure geometry did not settle before exit evidence capture.');
  });
}


async function settleDetailComposition(page: import('@playwright/test').Page, detail: import('@playwright/test').Locator) {
  await detail.evaluate(async (dialog) => {
    const layout = dialog.querySelector<HTMLElement>('.display-hamper__detail-layout--mobile');
    if (!layout) throw new Error('Mobile Detail layout is missing during responsive settling.');
    const finiteAnimations = layout.getAnimations({ subtree: true }).filter((animation) => {
      const timing = animation.effect?.getComputedTiming();
      return animation.playState === 'running'
        && Boolean(timing)
        && Number.isFinite(timing?.endTime)
        && (timing?.endTime ?? 0) < 1_500;
    });
    await Promise.all(finiteAnimations.map((animation) => animation.finished.catch(() => undefined)));
    let previous = '';
    let stableFrames = 0;
    for (let frame = 0; frame < 90 && stableFrames < 4; frame += 1) {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const selectors = ['.display-hamper__detail-layout--mobile', '.display-hamper__detail-basket-rail',
        '.display-hamper-basket', '.display-hamper__detail-content', '.display-hamper__sheet'];
      const geometry = selectors.map((selector) => {
        const node = dialog.querySelector<HTMLElement>(selector);
        if (!node) return 'missing';
        const rect = node.getBoundingClientRect();
        return [rect.top, rect.right, rect.bottom, rect.left, rect.width, rect.height]
          .map((value) => value.toFixed(3)).join(',');
      }).join('|');
      if (geometry === previous) stableFrames += 1;
      else stableFrames = 0;
      previous = geometry;
    }
    if (stableFrames < 4) throw new Error('Mobile Detail composition did not reach four stable frames after viewport resize.');
  });
}

async function settleSearchResultInteraction(
  page: import('@playwright/test').Page,
  _result: import('@playwright/test').Locator,
  detail: import('@playwright/test').Locator,
) {
  // Let the finite result entrance/update motion finish. Playwright's own
  // locator.click() then owns visibility, stability, scrolling and hit testing.
  await detail.scrollIntoViewIfNeeded();
  await page.locator('.display-hamper__results').evaluate(async (results) => {
    const animations = results.getAnimations({ subtree: true }).filter((animation) => {
      const timing = animation.effect?.getComputedTiming();
      return animation.playState === 'running'
        && Boolean(timing)
        && Number.isFinite(timing?.endTime)
        && (timing?.endTime ?? 0) < 2_000;
    });
    await Promise.all(animations.map((animation) => animation.finished.catch(() => undefined)));
  });
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const platform = await page.locator('.display-hamper').getAttribute('data-platform');
  if (platform === 'desktop') {
    const rowGeometry = await page.locator('.display-hamper__results').evaluate((results) => {
      const cards = Array.from(results.querySelectorAll<HTMLElement>('.display-search-result--desktop'));
      // offsetTop/offsetHeight measure grid layout slots, not the visual
      // transform used by the hovered/focused card. getBoundingClientRect()
      // splits two cards in the same row when one is elevated on hover.
      const rows = new Map<number, { top: number; bottom: number; count: number }>();
      for (const card of cards) {
        const top = card.offsetTop;
        const bottom = top + card.offsetHeight;
        const row = rows.get(top) ?? { top, bottom, count: 0 };
        row.bottom = Math.max(row.bottom, bottom);
        row.count += 1;
        rows.set(top, row);
      }
      return { gridAutoRows: getComputedStyle(results).gridAutoRows, rows: Array.from(rows.values()).sort((a, b) => a.top - b.top) };
    });
    expect(rowGeometry.gridAutoRows, 'Desktop Search rows size to their card content').toBe('max-content');
    const arenaGeometry = await page.evaluate(() => {
      const workspace = document.querySelector<HTMLElement>('.display-hamper');
      const body = document.querySelector<HTMLElement>('.display-hamper__body');
      const catalog = document.querySelector<HTMLElement>('.display-hamper__catalog');
      const results = document.querySelector<HTMLElement>('.display-hamper__results');
      const basket = document.querySelector<HTMLElement>('.display-hamper-basket:not(.is-detail-context)');
      const rootStyle = workspace ? getComputedStyle(workspace) : null;
      return {
        bodyOverflow: body ? getComputedStyle(body).overflow : '',
        resultsHeight: results?.getBoundingClientRect().height ?? 0,
        resultsBottom: results?.getBoundingClientRect().bottom ?? 0,
        catalogBottom: catalog?.getBoundingClientRect().bottom ?? 0,
        basketExpanded: basket?.classList.contains('is-expanded') ?? false,
        basketRightGap: basket ? window.innerWidth - basket.getBoundingClientRect().right : 0,
        basketBottomGap: basket ? window.innerHeight - basket.getBoundingClientRect().bottom : 0,
        workspacePaddingRight: rootStyle?.paddingRight ?? '',
        workspacePaddingBottom: rootStyle?.paddingBottom ?? '',
      };
    });
    expect(arenaGeometry.bodyOverflow, 'Desktop workspace must not clip the Basket elevation').toBe('visible');
    expect(arenaGeometry.resultsHeight, 'Desktop Search keeps a useful, flexible observation area').toBeGreaterThan(200);
    expect(arenaGeometry.resultsBottom, 'Search result scrolling ends within the catalog track').toBeLessThanOrEqual(arenaGeometry.catalogBottom + 1);
    if (arenaGeometry.basketExpanded) {
      // Expanded desktop Basket is a viewport-anchored surface. Validate its
      // actual visible edge clearance, not CSS margins (fixed elements use 0).
      expect(arenaGeometry.basketRightGap, 'Expanded Basket keeps a visible right-edge gutter').toBeGreaterThanOrEqual(8);
      expect(arenaGeometry.basketBottomGap, 'Expanded Basket clears the viewport bottom edge').toBeGreaterThanOrEqual(14);
    }
    for (let index = 1; index < rowGeometry.rows.length; index += 1) {
      expect(rowGeometry.rows[index - 1].bottom, 'Desktop Search card rows do not overlap').toBeLessThanOrEqual(rowGeometry.rows[index].top + 1);
    }
  }
  await detail.click();
}

async function settleDialogMotion(page: import('@playwright/test').Page, dialog: import('@playwright/test').Locator) {
  await dialog.evaluate(async (element) => {
    await Promise.all(element.getAnimations({ subtree: true }).map((animation) => animation.finished.catch(() => undefined)));
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
}

async function captureGeometry(page: import('@playwright/test').Page, viewport: { id: string; width: number; height: number }) {
  return page.evaluate(({ id }) => {
    const selectors = [
      '.hamper-display-overlay',
      '.display-hamper',
      '.display-hamper__top',
      '.display-hamper__intro',
      '.display-hamper__toolbar',
      '.display-hamper__body',
      '.display-hamper__catalog',
      '.display-hamper__results',
      '.display-hamper-basket',
      '.display-hamper-basket__summary',
      '.display-hamper-basket__panel',
      '.display-hamper-basket__lines',
      '.display-hamper__detail-dialog',
      '.display-hamper__session-switcher',
      '.display-hamper__review',
    ];
    const properties = [
      'display', 'position', 'width', 'height', 'min-width', 'max-width',
      'min-height', 'max-height', 'padding', 'margin', 'gap', 'overflow',
      'overflow-x', 'overflow-y', 'flex', 'grid-template-columns', 'z-index',
      'transform', 'opacity', 'visibility',
    ];
    const nodes = selectors.flatMap((selector) => {
      const element = document.querySelector<HTMLElement>(selector);
      if (!element) return [];
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return [{
        selector,
        rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height, top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left },
        scroll: { clientWidth: element.clientWidth, scrollWidth: element.scrollWidth, clientHeight: element.clientHeight, scrollHeight: element.scrollHeight, scrollTop: element.scrollTop },
        computed: Object.fromEntries(properties.map((property) => [property, style.getPropertyValue(property)])),
      }];
    });

    const matchedRules: Array<{ selector: string; stylesheet: string; condition: string; declarations: Record<string, string> }> = [];
    const targets = selectors.flatMap((selector) => {
      const element = document.querySelector<HTMLElement>(selector);
      return element ? [{ selector, element }] : [];
    });
    const walk = (rules: CSSRuleList, stylesheet: string, condition: string, active: boolean) => {
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSStyleRule) {
          if (!active) continue;
          const declarations = Object.fromEntries(Array.from(rule.style)
            .filter((property) => properties.includes(property))
            .map((property) => [property, rule.style.getPropertyValue(property).trim()]));
          if (!Object.keys(declarations).length) continue;
          for (const target of targets) {
            try {
              if (target.element.matches(rule.selectorText)) {
                matchedRules.push({ selector: rule.selectorText, stylesheet, condition, declarations });
                break;
              }
            } catch { /* Ignore selectors unsupported by Element.matches, such as pseudo-elements. */ }
          }
          continue;
        }
        if (!('cssRules' in rule)) continue;
        const group = rule as CSSGroupingRule & { conditionText?: string };
        const nextCondition = group.conditionText || group.constructor.name;
        let nextActive = active;
        if (rule instanceof CSSMediaRule) nextActive = active && window.matchMedia(rule.conditionText).matches;
        if (rule instanceof CSSSupportsRule) nextActive = active && CSS.supports(rule.conditionText);
        try { walk(group.cssRules, stylesheet, [condition, nextCondition].filter(Boolean).join(' > '), nextActive); }
        catch { /* A stylesheet may expose a nested rule list that Chromium denies. */ }
      }
    };
    for (const sheet of Array.from(document.styleSheets)) {
      try { walk(sheet.cssRules, sheet.href ?? 'inline', '', true); }
      catch { /* Cross-origin stylesheets are recorded by computed styles, not readable CSSOM. */ }
    }

    const width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;
    return {
      viewport: { id, width, height, devicePixelRatio: window.devicePixelRatio },
      document: {
        clientWidth: width,
        scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
        clientHeight: height,
        scrollHeight: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
        horizontalOverflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - width,
      },
      nodes,
      matchedRules,
      duplicateIds: Array.from(document.querySelectorAll('[id]')).map((element) => element.id)
        .filter((value, index, all) => all.indexOf(value) !== index),
    };
  }, { id: viewport.id });
}

async function emulatePlatform(
  page: import('@playwright/test').Page,
  platform: 'desktop' | 'mobile' | 'tablet',
  screenWidth: number,
  screenHeight: number,
) {
  await page.addInitScript(({ platform, screenWidth, screenHeight }) => {
    const originalMatchMedia = window.matchMedia.bind(window);
    let currentPlatform = platform;
    let currentScreenWidth = screenWidth;
    let currentScreenHeight = screenHeight;
    const forcedMatches: Record<string, boolean> = {
      '(pointer: fine)': currentPlatform === 'desktop',
      '(hover: hover)': currentPlatform === 'desktop',
      '(pointer: coarse)': currentPlatform !== 'desktop',
    };
    const setPlatform = (
      nextPlatform: 'desktop' | 'mobile' | 'tablet',
      nextWidth?: number,
      nextHeight?: number,
    ) => {
      currentPlatform = nextPlatform;
      currentScreenWidth = nextWidth ?? (nextPlatform === 'desktop' ? 1440 : nextPlatform === 'tablet' ? 1024 : 390);
      currentScreenHeight = nextHeight ?? (nextPlatform === 'desktop' ? 900 : nextPlatform === 'tablet' ? 768 : 844);
      forcedMatches['(pointer: fine)'] = nextPlatform === 'desktop';
      forcedMatches['(hover: hover)'] = nextPlatform === 'desktop';
      forcedMatches['(pointer: coarse)'] = nextPlatform !== 'desktop';
      window.dispatchEvent(new Event('resize'));
    };
    Object.defineProperty(window, '__retailosSetPlatformForTest', {
      configurable: true,
      value: setPlatform,
    });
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
    Object.defineProperty(navigator, 'maxTouchPoints', {
      configurable: true,
      get: () => currentPlatform === 'desktop' ? 0 : 5,
    });
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      get: () => currentPlatform === 'mobile'
        ? 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36'
        : currentPlatform === 'tablet'
          ? 'Mozilla/5.0 (Linux; Android 14; SM-X900) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36'
          : 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
    });
    Object.defineProperty(window.screen, 'width', { configurable: true, get: () => currentScreenWidth });
    Object.defineProperty(window.screen, 'height', { configurable: true, get: () => currentScreenHeight });
  }, { platform, screenWidth, screenHeight });
}

async function runHamperJourney(
  page: import('@playwright/test').Page,
  testInfo: import('@playwright/test').TestInfo,
  platform: 'desktop' | 'mobile',
  viewports: readonly { id: string; width: number; height: number }[],
) {
  test.setTimeout(120_000);
  const runtimeErrors: string[] = [];
  const externalTransportErrors: string[] = [];
  page.on('pageerror', (error) => runtimeErrors.push(error.message));
  page.on('requestfailed', (request) => {
    const url = request.url();
    const failure = request.failure()?.errorText ?? 'unknown request failure';
    let parsedUrl: URL | null = null;
    try {
      parsedUrl = new URL(url);
    } catch {
      // Keep malformed or non-URL request failures visible as runtime failures.
    }
    const isExpectedRealtimePlaceholderFailure = parsedUrl?.hostname === 'retailos-auth-ci.invalid'
      && (parsedUrl.protocol === 'wss:' || parsedUrl.protocol === 'https:')
      && parsedUrl.pathname === '/realtime/v1/websocket'
      && parsedUrl.searchParams.get('apikey') === 'sb_publishable_ci_placeholder'
      && failure.includes('ERR_NAME_NOT_RESOLVED');
    const isExpectedPickedListPlaceholderFailure = parsedUrl?.protocol === 'https:'
      && parsedUrl.hostname === 'retailos-auth-ci.invalid'
      && parsedUrl.pathname === '/rest/v1/rpc/get_hamper_picked_list'
      && request.method() === 'POST'
      && failure.includes('ERR_NAME_NOT_RESOLVED');
    const isExpectedCiPlaceholderFailure = isExpectedRealtimePlaceholderFailure
      || isExpectedPickedListPlaceholderFailure;
    const isExpectedDataWorkerHandshakeRejection = parsedUrl?.protocol === 'wss:'
      && parsedUrl.hostname === 'retailos-data-dev.go-retailos.workers.dev'
      && parsedUrl.pathname === '/ws'
      && failure.includes('403');
    if (isExpectedCiPlaceholderFailure || isExpectedDataWorkerHandshakeRejection) {
      externalTransportErrors.push(`${url}: ${failure}`);
      return;
    }
    runtimeErrors.push(`Request failed: ${url} (${failure})`);
  });
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const value = message.text();
    // Chromium emits this URL-less console summary for failed resource loads.
    // The requestfailed handler above records each underlying request with its URL,
    // classifying the two explicit CI placeholders and preserving all other failures.
    if (value === 'Failed to load resource: net::ERR_NAME_NOT_RESOLVED') return;
    // CI deliberately supplies a non-routable placeholder Supabase origin. Match
    // only its exact Realtime endpoint, placeholder key and DNS failure signature.
    if (
      value.includes("WebSocket connection to 'wss://retailos-auth-ci.invalid/realtime/v1/websocket?apikey=sb_publishable_ci_placeholder&vsn=2.0.0'")
      && value.includes('net::ERR_NAME_NOT_RESOLVED')
    ) {
      externalTransportErrors.push(value);
      return;
    }
    if (
      value.includes("WebSocket connection to 'wss://retailos-data-dev.go-retailos.workers.dev/ws")
      && value.includes('Unexpected response code: 403')
    ) {
      externalTransportErrors.push(value);
      return;
    }
    runtimeErrors.push(value);
  });

  const firstViewport = viewports[0];
  await emulatePlatform(page, platform, firstViewport.width, firstViewport.height);
  if (platform === 'mobile') {
    await page.addInitScript(() => {
      const mediaDevices = navigator.mediaDevices;
      if (!mediaDevices) return;
      Object.defineProperty(mediaDevices, 'getUserMedia', {
        configurable: true,
        value: () => Promise.reject(new DOMException('Phase 2B fixture camera permission denied', 'NotAllowedError')),
      });
    });
  }
  await seedAuthenticatedSession(page);
  await page.setViewportSize({ width: firstViewport.width, height: firstViewport.height });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();
  const platformRoot = platform === 'desktop' ? '.authenticated-shell-root--desktop' : '.authenticated-shell-root--mobile';
  await expect(page.locator(platformRoot)).toHaveCount(1);

  const fixture = await seedHamperFixture(page);
  expect(fixture.releaseId).toBe('hmp-phase2b-fixture-r1');
  expect(fixture.price).toBe(80_000);

  await page.locator('.seasonal-launcher--tet').click();
  await expect(page.locator('.seasonal-page--tet')).toBeVisible();
  await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
  await expect(page.locator('.hamper-workspace')).toBeVisible();
  await page.locator('.hamper-capability--display').click();
  await expect(page.locator('.hamper-display-overlay--open')).toBeVisible();
  await expect(page.locator('.display-hamper')).toBeVisible();
  await expect(page.locator('.display-hamper')).toHaveAttribute('aria-busy', 'false');
  await expect(page.locator('.display-hamper').getByText('HMP PHASE 2B PRODUCT')).toHaveCount(0);

  const search = page.getByRole('textbox', { name: 'Tìm sản phẩm' });
  await expect(search).toBeVisible();
  if (platform === 'mobile') {
    const root = page.locator('.display-hamper');
    const composition = page.locator('.display-hamper__composition');
    await expect(root).toHaveAttribute('data-mobile-search-focused', 'false');
    await expect(composition).toBeVisible();
    await expect(page.locator('.display-hamper__mobile-composition-bar')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Tạo bộ' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Các bộ' })).toBeVisible();
    await expect(composition.locator('.display-hamper__composition-heading')).toBeHidden();
    await page.getByRole('button', { name: 'Tạo bộ' }).click();
    await expect(page.getByRole('button', { name: 'Tăng số lượng Hamper 1' })).toBeVisible();
    const mobileQuantity = page.locator('.display-hamper__mobile-composition-quantity > strong');
    await expect(mobileQuantity).toHaveText('1');
    await page.getByRole('button', { name: 'Tăng số lượng Hamper 1' }).click();
    await expect(mobileQuantity).toHaveText('2');
  }
  await search.fill('HMP PHASE 2B PRODUCT');
  await expect(page.locator('.display-hamper__result[data-display-result-id="gold:00012345"]')).toBeVisible();
  if (platform === 'mobile') {
    const root = page.locator('.display-hamper');
    const compositionToggle = page.getByRole('button', { name: 'Các bộ' });
    const composition = page.locator('.display-hamper__composition');
    const resultList = page.locator('.display-hamper__results');
    await expect(root).toHaveAttribute('data-mobile-search-focused', 'true');
    await expect(page.locator('.display-hamper__mobile-composition-bar')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Thêm bộ' })).toBeVisible();
    await expect(composition.locator('.display-hamper__composition-heading')).toBeHidden();
    const mobileResultGeometry = await page.locator('.display-search-result--mobile').first().evaluate((card) => {
      const rect = (selector: string) => {
        const node = card.querySelector<HTMLElement>(selector);
        if (!node) throw new Error('Missing mobile search region: ' + selector);
        const value = node.getBoundingClientRect();
        return { top: value.top, right: value.right, bottom: value.bottom, left: value.left };
      };
      const cardRect = card.getBoundingClientRect();
      return { card: { top: cardRect.top, right: cardRect.right, bottom: cardRect.bottom, left: cardRect.left },
        identity: rect('.display-search-result__identity'), commercial: rect('.display-search-result__commercial'),
        price: rect('.display-search-result__price-anchor') };
    });
    expect(mobileResultGeometry.commercial.top, 'Mobile price and stock details must follow product identity').toBeGreaterThanOrEqual(mobileResultGeometry.identity.bottom - 1);
    expect(mobileResultGeometry.price.left, 'Mobile price must stay inside its result card').toBeGreaterThanOrEqual(mobileResultGeometry.card.left - 1);
    expect(mobileResultGeometry.price.right, 'Mobile price must stay inside its result card').toBeLessThanOrEqual(mobileResultGeometry.card.right + 1);

    // A reduced visual viewport emulates the real keyboard-covered layout in CI.
    await page.setViewportSize({ width: 390, height: 450 });
    await expect(root).toHaveAttribute('data-mobile-keyboard-open', 'true');
    const keyboardGeometry = await root.evaluate((element) => {
      const rootRect = element.getBoundingClientRect();
      const list = element.querySelector<HTMLElement>('.display-hamper__results');
      if (!list) throw new Error('Search results must retain a bounded scroll owner while the keyboard is open.');
      const listRect = list.getBoundingClientRect();
      const composition = element.querySelector<HTMLElement>('.display-hamper__composition');
      const compositionRect = composition?.getBoundingClientRect();
      const paddingBottom = Number.parseFloat(getComputedStyle(element).paddingBottom) || 0;
      return {
        rootHeight: rootRect.height,
        visibleViewportHeight: window.visualViewport?.height ?? window.innerHeight,
        listHeight: listRect.height,
        listTop: listRect.top,
        listBottom: listRect.bottom,
        compositionBottom: compositionRect?.bottom ?? Number.POSITIVE_INFINITY,
        compositionPosition: composition ? getComputedStyle(composition).position : 'missing',
        usableBottom: rootRect.bottom - paddingBottom,
        rootOverflowY: getComputedStyle(element).overflowY,
        listOverflowY: getComputedStyle(list).overflowY,
      };
    });
    expect(keyboardGeometry.rootHeight).toBeLessThanOrEqual(keyboardGeometry.visibleViewportHeight + 1);
    expect(keyboardGeometry.listHeight).toBeGreaterThan(0);
    expect(keyboardGeometry.rootOverflowY).toBe('hidden');
    expect(keyboardGeometry.listOverflowY).toBe('auto');
    expect(keyboardGeometry.listBottom).toBeLessThanOrEqual(keyboardGeometry.usableBottom + 1);
    expect(keyboardGeometry.compositionPosition, 'The active Hamper strip must stay in normal flow while iOS keyboard is open').toBe('static');
    expect(keyboardGeometry.listTop, 'Search results must begin after the active Hamper strip, not underneath it').toBeGreaterThanOrEqual(keyboardGeometry.compositionBottom - 1);

    await compositionToggle.click();
    await expect(root).toHaveAttribute('data-mobile-composition-expanded', 'true');
    await expect(composition.locator('.display-hamper__composition-heading')).toBeVisible();
    await expect(search).toHaveValue('HMP PHASE 2B PRODUCT');
    await expect(page.locator('.display-hamper__result[data-display-result-id="gold:00012345"]')).toBeVisible();

    await page.getByRole('button', { name: 'Thu gọn' }).click();
    await expect(root).toHaveAttribute('data-mobile-composition-expanded', 'false');
    await expect(composition.locator('.display-hamper__composition-heading')).toBeHidden();
    await expect(search).toHaveValue('HMP PHASE 2B PRODUCT');
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(root).toHaveAttribute('data-mobile-keyboard-open', 'false');
  }
  await expect(page.locator('.display-hamper__intro p')).toHaveCount(0);
  if (platform === 'desktop') {
    const desktopResultGeometry = await page.locator('.display-search-result--desktop').first().evaluate((row) => {
      const commercial = row.querySelector<HTMLElement>('.display-search-result__commercial');
      const rowRect = row.getBoundingClientRect();
      const commercialRect = commercial?.getBoundingClientRect();
      return {
        rowWidth: rowRect.width,
        commercialRight: commercialRect?.right ?? Number.POSITIVE_INFINITY,
        rowRight: rowRect.right,
        commercialScrollWidth: commercial?.scrollWidth ?? Number.POSITIVE_INFINITY,
        commercialClientWidth: commercial?.clientWidth ?? 0,
      };
    });
    expect(desktopResultGeometry.rowWidth, 'Desktop Search result has a measurable bounded surface').toBeGreaterThan(0);
    expect(desktopResultGeometry.commercialRight, 'Desktop commercial facts stay inside the result surface')
      .toBeLessThanOrEqual(desktopResultGeometry.rowRight + 1);
    expect(desktopResultGeometry.commercialScrollWidth, 'Desktop commercial facts do not create internal horizontal overflow')
      .toBeLessThanOrEqual(desktopResultGeometry.commercialClientWidth + 1);
  }

  await page.getByRole('button', { name: 'Mở các giỏ đã cất' }).click();
  const sessions = page.getByRole('dialog', { name: 'Các giỏ đã cất', exact: true });
  await expect(sessions).toBeVisible();
  await settleDialogMotion(page, sessions);
  if (platform === 'mobile') {
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(sessions).toHaveAttribute('data-session-platform', 'mobile');
    const sessionRect = await sessions.evaluate((node) => {
      const rect = node.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, height: rect.height, viewportHeight: window.innerHeight };
    });
    expect(sessionRect.top).toBeGreaterThanOrEqual(-1);
    expect(sessionRect.bottom).toBeLessThanOrEqual(sessionRect.viewportHeight + 1);
    await page.setViewportSize({ width: 390, height: 844 });
  }
  expect(await sessions.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Shift+Tab');
  expect(await sessions.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  await expect(sessions).toHaveAttribute('data-session-platform', platform);
  await expect(sessions).toHaveClass(new RegExp('display-hamper__session-switcher--' + platform));
  expect(await sessions.evaluate((node) => node.tagName.toLowerCase())).toBe(platform === 'mobile' ? 'section' : 'aside');
  await sessions.getByRole('button', { name: /Tiếp tục giỏ này/ }).click();

  const basket = page.locator('.display-hamper-basket');
  await expect(basket).toBeVisible();
  await expect(basket).toHaveAttribute('data-basket-platform', platform);
  if (platform === 'mobile') {
    await expect(basket.locator('.display-hamper-basket__mobile-composition')).toHaveCount(1);
    await expect(basket.locator('.display-hamper-basket__mobile-dock .display-hamper-basket__summary')).toHaveCount(1);
  } else {
    await expect(basket.locator('.display-hamper-basket__mobile-composition')).toHaveCount(0);
    await expect(basket.locator(':scope > .display-hamper-basket__summary')).toHaveCount(1);
  }
  await expect(basket).toContainText('1 mặt hàng · 1 đơn vị');
  if (platform === 'mobile') {
    // Exercise the keyboard layout only after the retained session has restored
    // a real Basket line. An empty Working State must not render a fake Basket.
    const mobileRoot = page.locator('.display-hamper[data-platform="mobile"]');
    const mobileSearch = page.getByRole('textbox', { name: 'Tìm sản phẩm' });
    await mobileSearch.focus();
    await page.setViewportSize({ width: 390, height: 450 });
    await expect(mobileRoot).toHaveAttribute('data-mobile-keyboard-open', 'true');
    const keyboardBasket = page.locator('.display-hamper-basket[data-basket-platform="mobile"]:not(.is-detail-context)');
    await expect(keyboardBasket, 'A non-empty Basket remains discoverable while the iOS keyboard is open').toBeVisible();
    const keyboardBasketRect = await keyboardBasket.boundingBox();
    expect(keyboardBasketRect?.height ?? 0).toBeGreaterThan(40);
    await keyboardBasket.locator('.display-hamper-basket__summary').click();
    await expect(keyboardBasket).toHaveClass(/is-expanded/);
    await expect(keyboardBasket.locator('.display-hamper-basket__panel')).toBeVisible();
    await keyboardBasket.locator('.display-hamper-basket__summary').click();
    await expect(keyboardBasket).not.toHaveClass(/is-expanded/);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(mobileRoot).toHaveAttribute('data-mobile-keyboard-open', 'false');
    await mobileSearch.evaluate((node) => (node as HTMLInputElement).blur());
  }
  await expect(basket.locator('.display-hamper-basket__collapse')).toHaveCount(0);
  await expect(basket.locator('.display-hamper-basket__footer')).not.toContainText('Working State chỉ lưu cục bộ');
  await basket.locator('.display-hamper-basket__summary').click();
  const basketPanel = basket.locator('.display-hamper-basket__panel');
  await expect.poll(() => basketPanel.evaluate((node) => node.getAnimations().some((animation) => animation.playState === 'running'))).toBe(true);
  await expect(basket.locator('.display-hamper-basket__line')).toContainText(fixture.productName);
  // The Review action belongs to the fully expanded Desktop panel. Do not click
  // while its height animation is still in flight; that would test an unstable surface.
  await settleBasketMotion(page);

  await basket.getByRole('button', { name: 'Rà soát giỏ' }).click();
  const review = page.getByRole('dialog', { name: 'Rà soát Giỏ Hamper' });
  await expect(review).toBeVisible();
  expect(await review.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Shift+Tab');
  expect(await review.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  await expect(review).toHaveAttribute('data-decision-platform', platform);
  await expect(review).toHaveClass(new RegExp('display-hamper__decision--' + platform));
  expect(await review.evaluate((node) => node.tagName.toLowerCase())).toBe(platform === 'mobile' ? 'section' : 'aside');
  await expect(review).toContainText(fixture.productName);
  await review.getByRole('button', { name: 'Đóng rà soát' }).click();
  await expect(review).toHaveCount(0);

  await page.getByRole('button', { name: 'Về Hamper Kit' }).click();
  const exitDecision = page.getByRole('dialog', { name: 'Rời phần đang làm?' });
  await expect(exitDecision).toBeVisible();
  expect(await exitDecision.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  await page.keyboard.press('Shift+Tab');
  expect(await exitDecision.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  await expect(exitDecision).toHaveAttribute('data-decision-platform', platform);
  await expect(exitDecision).toHaveClass(new RegExp('display-hamper__decision--' + platform));
  await exitDecision.getByRole('button', { name: 'Tiếp tục làm' }).click();
  await expect(exitDecision).toHaveCount(0);
  await expect(basket).toContainText('1 mặt hàng · 1 đơn vị');
  // On Mobile the expanded Basket overlays the discovery surface; close it before selecting another product.
  await basket.locator('.display-hamper-basket__summary').click();
  await expect(basket.locator('.display-hamper-basket__summary')).toHaveAttribute('aria-expanded', 'false');

  const originalBasketNode = await basket.evaluateHandle((node) => node);
  await page.locator('.display-hamper__result[data-display-result-id="gold:00012345"]').click();
  const detail = page.getByRole('dialog', { name: fixture.productName });
  await expect(detail).toBeVisible();
  await expect(detail).toHaveAttribute('data-detail-platform', platform);
  await expect(detail).toContainText('80.000 ₫');
  await expect(detail.locator('.display-hamper__detail-layout')).toHaveClass(new RegExp(platform === 'desktop' ? 'display-hamper__detail-layout--desktop' : 'display-hamper__detail-layout--mobile'));
  await expect(detail).toHaveAttribute('aria-modal', 'true');
  await expect(detail.locator('.display-hamper__detail-basket-rail .display-hamper-basket')).toHaveCount(1);
  expect(await detail.locator('.display-hamper__detail-basket-rail .display-hamper-basket')
    .evaluate((node, original) => node === original, originalBasketNode),
    platform + ' Basket DOM identity is preserved when moving into Detail');
  await expect(detail.locator('.display-hamper__detail-content .display-hamper__sheet')).toBeVisible();
  if (platform === 'desktop') {
    const desktopDetailGeometry = await detail.locator('.display-hamper__detail-scroll-content--desktop').evaluate((content) => {
      const commercial = content.querySelector<HTMLElement>('.display-hamper__detail-desktop-commercial');
      const rect = commercial?.getBoundingClientRect();
      return {
        clientWidth: content.clientWidth,
        scrollWidth: content.scrollWidth,
        commercialLeft: rect?.left ?? Number.NEGATIVE_INFINITY,
        commercialRight: rect?.right ?? Number.POSITIVE_INFINITY,
        contentLeft: content.getBoundingClientRect().left,
        contentRight: content.getBoundingClientRect().right,
      };
    });
    expect(desktopDetailGeometry.scrollWidth, 'Desktop Detail content has no horizontal scrolling surface')
      .toBeLessThanOrEqual(desktopDetailGeometry.clientWidth + 1);
    expect(desktopDetailGeometry.commercialLeft, 'Desktop commercial region starts within Detail content')
      .toBeGreaterThanOrEqual(desktopDetailGeometry.contentLeft - 1);
    expect(desktopDetailGeometry.commercialRight, 'Desktop commercial region ends within Detail content')
      .toBeLessThanOrEqual(desktopDetailGeometry.contentRight + 1);
  }
  const semanticMotion = await detail.evaluate((dialog) => {
    const sheet = dialog.querySelector<HTMLElement>('.display-hamper__sheet')!;
    const name = sheet.querySelector<HTMLElement>('[data-detail-motion="product-name"]')!;
    const stock = sheet.querySelector<HTMLElement>('[data-detail-motion="stock-state"]')!;
    const toMilliseconds = (value: string) => {
      const amount = Number.parseFloat(value);
      return value.trim().endsWith('ms') ? amount : amount * 1000;
    };
    return {
      surfaceDurationMs: toMilliseconds(getComputedStyle(sheet).animationDuration),
      semanticDelayMs: toMilliseconds(getComputedStyle(name).animationDelay),
      stockShadow: getComputedStyle(stock).boxShadow,
      stockBorderRadius: getComputedStyle(stock).borderRadius,
      stockBeforeContent: getComputedStyle(stock, '::before').content,
    };
  });
  expect(semanticMotion.surfaceDurationMs, platform + ' Detail surface has a platform-owned entrance').toBeGreaterThan(0);
  expect(semanticMotion.semanticDelayMs, platform + ' semantic content waits for the surface')
    .toBeGreaterThanOrEqual(semanticMotion.surfaceDurationMs);
  expect(semanticMotion.stockShadow, platform + ' stock state has no rectangular halo').toBe('none');
  expect(semanticMotion.stockBorderRadius, platform + ' positive stock remains plain text, not a card').toBe('0px');
  expect(semanticMotion.stockBeforeContent, platform + ' stock state does not add a detached status dot').toBe('none');
  const detailComposition = await detail.evaluate((dialog) => {
    const rail = dialog.querySelector<HTMLElement>('.display-hamper__detail-basket-rail');
    const content = dialog.querySelector<HTMLElement>('.display-hamper__detail-content');
    const railRect = rail?.getBoundingClientRect();
    const contentRect = content?.getBoundingClientRect();
    return {
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      rail: railRect ? { left: railRect.left, right: railRect.right, top: railRect.top, bottom: railRect.bottom, width: railRect.width } : null,
      content: contentRect ? { left: contentRect.left, right: contentRect.right, top: contentRect.top, bottom: contentRect.bottom, width: contentRect.width } : null,
      documentWidth: document.documentElement.scrollWidth,
    };
  });
  expect(detailComposition.rail?.width, platform + ' Detail Basket rail width').toBeGreaterThan(0);
  expect(detailComposition.content?.width, platform + ' Detail content width').toBeGreaterThan(0);
  expect(detailComposition.documentWidth, platform + ' Detail document overflow').toBeLessThanOrEqual(detailComposition.viewportWidth + 1);
  if (platform === 'desktop') {
    expect(detailComposition.rail!.left, 'Desktop Basket rail is positioned after Detail').toBeGreaterThanOrEqual(detailComposition.content!.right - 1);
  } else {
    // Mobile stacks the Basket rail first, directly above the bottom-anchored Detail sheet.
    expect(detailComposition.rail!.bottom, 'Mobile Basket rail sits above the Detail content').toBeLessThanOrEqual(detailComposition.content!.top + 1);
    expect(detailComposition.rail!.top, 'Mobile Basket rail remains inside the viewport').toBeGreaterThanOrEqual(-1);
  }
  await detail.getByRole('button', { name: 'Thêm vào Giỏ Hamper' }).click();
  await expect(detail).toHaveCount(0);
  await expect(basket).toContainText('1 mặt hàng · 2 đơn vị');

  await expect.poll(async () => page.evaluate(async (userId) => {
    const module = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const state = await module.readDisplayActiveWorkingState(userId);
    return state?.lines[0]?.quantity ?? 0;
  }, fixture.userId)).toBe(2);

  await basket.locator('.display-hamper-basket__summary').click();
  await expect(basket.locator('.display-hamper-basket__line')).toContainText('2');

  const geometry: unknown[] = [];
  const outputDir = testInfo.outputPath('hamper-phase2b');
  await mkdir(outputDir, { recursive: true });
  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await settleBasketMotion(page);

    const expanded = await captureGeometry(page, viewport);
    const expandedRoot = expanded.nodes.find((node) => node.selector === '.display-hamper');
    expect(expandedRoot?.rect.width, viewport.id + ' expanded Display width').toBeGreaterThan(0);
    expect(expandedRoot?.rect.height, viewport.id + ' expanded Display height').toBeGreaterThan(0);
    expect(expanded.document.horizontalOverflow, viewport.id + ' expanded horizontal overflow').toBeLessThanOrEqual(1);
    expect(expanded.duplicateIds, viewport.id + ' expanded duplicate IDs').toEqual([]);

    const expandedScreenshot = testInfo.outputPath('hamper-phase2b', viewport.id + '-basket-expanded.png');
    const expandedEvidence = testInfo.outputPath('hamper-phase2b', viewport.id + '-basket-expanded.json');
    await page.screenshot({ path: expandedScreenshot, animations: 'disabled' });
    await writeFile(expandedEvidence, JSON.stringify(expanded, null, 2));
    await testInfo.attach(viewport.id + '-expanded-geometry', { path: expandedEvidence, contentType: 'application/json' });
    await testInfo.attach(viewport.id + '-expanded-viewport', { path: expandedScreenshot, contentType: 'image/png' });

    await basket.locator('.display-hamper-basket__summary').click();
    await expect(basket.locator('.display-hamper-basket__summary')).toHaveAttribute('aria-expanded', 'false');
    await settleBasketMotion(page);
    const collapsed = await captureGeometry(page, viewport);
    expect(collapsed.document.horizontalOverflow, viewport.id + ' collapsed horizontal overflow').toBeLessThanOrEqual(1);
    expect(collapsed.duplicateIds, viewport.id + ' collapsed duplicate IDs').toEqual([]);

    const collapsedScreenshot = testInfo.outputPath('hamper-phase2b', viewport.id + '-basket-collapsed.png');
    const collapsedEvidence = testInfo.outputPath('hamper-phase2b', viewport.id + '-basket-collapsed.json');
    await page.screenshot({ path: collapsedScreenshot, animations: 'disabled' });
    await writeFile(collapsedEvidence, JSON.stringify(collapsed, null, 2));
    await testInfo.attach(viewport.id + '-collapsed-geometry', { path: collapsedEvidence, contentType: 'application/json' });
    await testInfo.attach(viewport.id + '-collapsed-viewport', { path: collapsedScreenshot, contentType: 'image/png' });

    geometry.push({ viewport, expanded, collapsed });
    await basket.locator('.display-hamper-basket__summary').click();
    await expect(basket.locator('.display-hamper-basket__summary')).toHaveAttribute('aria-expanded', 'true');
    await settleBasketMotion(page);
  }

  if (platform === 'desktop') {
    // Change only the resolved interaction platform while the same Display controller/session remains mounted.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
      const setter = (window as unknown as { __retailosSetPlatformForTest?: (next: 'desktop' | 'mobile') => void }).__retailosSetPlatformForTest;
      if (!setter) throw new Error('Platform test switch is unavailable');
      setter('mobile');
    });
    await expect(page.locator('.authenticated-shell-root--mobile')).toHaveCount(1);
    await expect(page.locator('.display-hamper')).toBeVisible();
    await expect(search).toHaveValue('HMP PHASE 2B PRODUCT');
    await expect(basket.locator('.display-hamper-basket__summary')).toHaveAttribute('aria-expanded', 'true');
    await expect(basket).toContainText('1 mặt hàng · 2 đơn vị');
    await expect.poll(async () => page.evaluate(async (userId) => {
      const module = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
      const state = await module.readDisplayActiveWorkingState(userId);
      return state ? { sessionId: state.sessionId, quantity: state.lines[0]?.quantity ?? 0 } : null;
    }, fixture.userId)).toEqual({ sessionId: fixture.sessionId, quantity: 2 });

    await page.evaluate(() => {
      const setter = (window as unknown as { __retailosSetPlatformForTest?: (next: 'desktop' | 'mobile') => void }).__retailosSetPlatformForTest;
      setter?.('desktop');
    });
    await expect(page.locator('.authenticated-shell-root--desktop')).toHaveCount(1);
    await expect(basket.locator('.display-hamper-basket__summary')).toHaveAttribute('aria-expanded', 'true');
    await page.setViewportSize({ width: 1440, height: 900 });
    await settleBasketMotion(page);
  }

  if (platform === 'mobile') {
    await page.setViewportSize({ width: 390, height: 844 });
    await settleBasketMotion(page);
    await basket.locator('.display-hamper-basket__summary').click();
    await expect(basket.locator('.display-hamper-basket__summary')).toHaveAttribute('aria-expanded', 'false');
    await page.setViewportSize({ width: 844, height: 390 });
    await page.getByRole('button', { name: 'Mở các giỏ đã cất' }).click();
    const landscapeExit = page.getByRole('dialog', { name: 'Chuyển sang giỏ khác?', exact: true });
    await expect(landscapeExit).toBeVisible();
    await expect(landscapeExit).toHaveAttribute('data-decision-platform', 'mobile');
    await settleDialogMotion(page, landscapeExit);
    const exitGeometry = await landscapeExit.evaluate((node) => {
      const rect = node.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, height: rect.height, viewportHeight: window.innerHeight };
    });
    expect(exitGeometry.top).toBeGreaterThanOrEqual(-1);
    expect(exitGeometry.bottom).toBeLessThanOrEqual(exitGeometry.viewportHeight + 1);
    await landscapeExit.getByRole('button', { name: 'Tiếp tục làm' }).click();
    await expect(landscapeExit).toHaveCount(0);
    await page.setViewportSize({ width: 390, height: 844 });
    await basket.locator('.display-hamper-basket__summary').click();
    await expect(basket.locator('.display-hamper-basket__summary')).toHaveAttribute('aria-expanded', 'true');
    const scannerButton = page.getByRole('button', { name: 'Quét barcode' });
    await expect(scannerButton).toBeVisible();
    await scannerButton.click();
    const scanner = page.getByRole('dialog', { name: 'Quét sản phẩm' });
    await expect(scanner).toBeVisible();
    await expect(scanner).toHaveAttribute('data-scanner-platform', 'mobile');
    await expect(scanner).toHaveClass(/display-seasonal-scanner--mobile/);
    await expect(scanner.getByRole('alert')).toContainText('Quyền camera bị từ chối');

    // First Escape belongs to the topmost Scanner; the expanded Basket underneath must retain state.
    await page.keyboard.press('Escape');
    await expect(scanner).toHaveCount(0);
    await expect(basket.locator('.display-hamper-basket__summary')).toHaveAttribute('aria-expanded', 'true');

    // A subsequent Escape is now owned by Basket and may collapse it.
    await page.keyboard.press('Escape');
    await expect(basket.locator('.display-hamper-basket__summary')).toHaveAttribute('aria-expanded', 'false');
  }

  expect(runtimeErrors, 'Hamper browser JavaScript/runtime errors').toEqual([]);
  await writeFile(testInfo.outputPath('hamper-phase2b-summary.json'), JSON.stringify({
    fixture,
    platform,
    viewportMatrix: viewports,
    geometry,
    runtimeErrors,
    externalTransportErrors: [...new Set(externalTransportErrors)],
  }, null, 2));
}

const desktopViewports = [
  { id: 'desktop-1440x900', width: 1440, height: 900 },
  { id: 'desktop-1280x720', width: 1280, height: 720 },
  { id: 'desktop-1024x768', width: 1024, height: 768 },
  { id: 'desktop-narrow-900x700', width: 900, height: 700 },
] as const;

const mobileViewports = [
  { id: 'mobile-390x844', width: 390, height: 844 },
  { id: 'mobile-360x800', width: 360, height: 800 },
  { id: 'mobile-320x568', width: 320, height: 568 },
  { id: 'mobile-landscape-844x390', width: 844, height: 390 },
] as const;

test('Hamper Display Desktop journey preserves the seeded Working State and records Desktop geometry', async ({ page }, testInfo) => {
  await runHamperJourney(page, testInfo, 'desktop', desktopViewports);
});

test('Hamper Display Mobile journey preserves the seeded Working State and records Mobile geometry', async ({ page }, testInfo) => {
  await runHamperJourney(page, testInfo, 'mobile', mobileViewports);
});


test('Hamper Display Tablet uses separate Discovery and Planning compositions in Landscape and Portrait', async ({ page }) => {
  test.setTimeout(120_000);
  await emulatePlatform(page, 'tablet', 1024, 768);
  await seedAuthenticatedSession(page);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();

  const fixture = await seedHamperFixture(page, 2);
  await page.locator('.seasonal-launcher--tet').click();
  await expect(page.locator('.seasonal-page--tet')).toBeVisible();
  await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
  await page.locator('.hamper-capability--display').click();

  const root = page.locator('.display-hamper[data-platform="tablet"]');
  await expect(root).toBeVisible();
  await root.getByRole('textbox', { name: 'Tìm sản phẩm' }).fill(fixture.productName);
  const result = root.locator('.display-search-result--tablet').filter({ hasText: fixture.productName }).first();
  await expect(result).toBeVisible();
  await result.getByRole('button', { name: /Thêm .* vào giỏ/ }).click();
  await expect(root.locator('.display-hamper__tablet-basket-outlet .display-hamper-basket')).toBeVisible();
  await result.click();
  const detail = page.locator('.display-hamper__detail-dialog[data-detail-platform="tablet"]');
  await expect(detail).toBeVisible();
  await expect(detail.locator('.display-hamper__sheet--detail-tablet')).toBeVisible();
  await detail.getByRole('button', { name: 'Đóng chi tiết' }).click();
  await expect(detail).toBeHidden();

  const landscape = await page.evaluate(() => {
    const composition = document.querySelector<HTMLElement>('.display-hamper__composition')?.getBoundingClientRect();
    const catalog = document.querySelector<HTMLElement>('.display-hamper__body')?.getBoundingClientRect();
    const basket = document.querySelector<HTMLElement>('.display-hamper__tablet-basket-outlet')?.getBoundingClientRect();
    return {
      catalogRight: catalog?.right ?? 0,
      compositionLeft: composition?.left ?? 0,
      basketInsidePlanning: Boolean(composition && basket && basket.top >= composition.top && basket.left >= composition.left),
    };
  });
  expect(landscape.compositionLeft).toBeGreaterThan(landscape.catalogRight - 24);
  expect(landscape.basketInsidePlanning).toBe(true);

  await page.evaluate(() => {
    const setPlatform = (window as Window & {
      __retailosSetPlatformForTest?: (platform: 'desktop' | 'mobile' | 'tablet', width?: number, height?: number) => void;
    }).__retailosSetPlatformForTest;
    setPlatform?.('tablet', 768, 1024);
  });
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(root.locator('.display-search-results--tablet')).toBeVisible();

  const portrait = await page.evaluate(() => {
    const catalog = document.querySelector<HTMLElement>('.display-hamper__body')?.getBoundingClientRect();
    const planning = document.querySelector<HTMLElement>('.display-hamper__composition')?.getBoundingClientRect();
    return {
      catalogBottom: catalog?.bottom ?? 0,
      planningTop: planning?.top ?? 0,
      width: planning?.width ?? 0,
    };
  });
  expect(portrait.planningTop).toBeGreaterThan(portrait.catalogBottom - 12);
  expect(portrait.width).toBeGreaterThan(600);
});

test('Hamper retained-session deletion is scoped and never removes the interrupted active checkpoint', async ({ page }) => {
  test.setTimeout(90_000);
  await emulatePlatform(page, 'desktop', 1440, 900);
  await seedAuthenticatedSession(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();

  const fixture = await seedHamperFixture(page);
  const seededSessions = await page.evaluate(async ({ userId, sourceSessionId }) => {
    const module = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const active = await module.readDisplayActiveWorkingState(userId);
    if (!active || active.sessionId !== sourceSessionId) throw new Error('Interrupted checkpoint fixture is missing.');
    const first = {
      ...active,
      sessionId: 'hmp-phase2c-retained-a',
      createdAt: '2026-12-17T08:00:00.000Z',
      updatedAt: '2026-12-17T08:30:00.000Z',
    };
    const second = {
      ...active,
      sessionId: 'hmp-phase2c-retained-b',
      createdAt: '2026-12-18T08:00:00.000Z',
      updatedAt: '2026-12-18T08:30:00.000Z',
    };
    await module.saveDisplayWorkingSession(first);
    await module.saveDisplayWorkingSession(second);
    const saved = await module.listDisplayWorkingSessions(userId);
    if (saved.length !== 2) throw new Error('Retained-session fixtures did not read back.');
    return { ids: saved.map((session: { sessionId: string }) => session.sessionId) };
  }, { userId: fixture.userId, sourceSessionId: fixture.sessionId });
  expect(seededSessions.ids).toHaveLength(2);

  await page.locator('.seasonal-launcher--tet').click();
  await expect(page.locator('.seasonal-page--tet')).toBeVisible();
  await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
  await page.locator('.hamper-capability--display').click();
  await expect(page.locator('.display-hamper')).toBeVisible();
  await page.getByRole('button', { name: 'Mở các giỏ đã cất' }).click();

  const sessions = page.getByRole('dialog', { name: 'Các giỏ đã cất', exact: true });
  await expect(sessions).toBeVisible();
  await expect(sessions.locator('.display-hamper__session-row-wrap')).toHaveCount(2);

  // A cancelled destructive confirmation must leave both IndexedDB and the visible list unchanged.
  await page.evaluate(() => { window.confirm = () => false; });
  await sessions.locator('.display-hamper__session-delete').first().click();
  await expect(sessions.locator('.display-hamper__session-row-wrap')).toHaveCount(2);
  const beforeDelete = await page.evaluate(async (userId) => {
    const module = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    return (await module.listDisplayWorkingSessions(userId)).map((session: { sessionId: string }) => session.sessionId);
  }, fixture.userId);
  expect(beforeDelete.sort()).toEqual([...seededSessions.ids].sort());

  // Delete exactly one retained record, then verify the other record remains.
  await page.evaluate(() => { window.confirm = () => true; });
  await sessions.locator('.display-hamper__session-delete').first().click();
  await expect(sessions.locator('.display-hamper__session-row-wrap')).toHaveCount(1);
  const afterSingleDelete = await page.evaluate(async (userId) => {
    const module = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    return (await module.listDisplayWorkingSessions(userId)).map((session: { sessionId: string }) => session.sessionId);
  }, fixture.userId);
  expect(afterSingleDelete).toHaveLength(1);
  expect(seededSessions.ids).toContain(afterSingleDelete[0]);

  // Bulk delete is limited to retained sessions; the interrupted active checkpoint is a separate store.
  await sessions.getByRole('button', { name: 'Xóa tất cả giỏ đã cất' }).click();
  await expect(sessions.locator('.display-hamper__session-row-wrap')).toHaveCount(0);
  const finalState = await page.evaluate(async (userId) => {
    const module = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const [saved, active] = await Promise.all([
      module.listDisplayWorkingSessions(userId),
      module.readDisplayActiveWorkingState(userId),
    ]);
    return {
      savedIds: saved.map((session: { sessionId: string }) => session.sessionId),
      activeSessionId: active?.sessionId ?? null,
      activeQuantity: active?.lines[0]?.quantity ?? 0,
    };
  }, fixture.userId);
  expect(finalState.savedIds).toEqual([]);
  expect(finalState.activeSessionId).toBe(fixture.sessionId);
  expect(finalState.activeQuantity).toBe(1);
});


for (const platform of ['desktop', 'mobile'] as const) {
 test(`Hamper ${platform} snapshot refresh reconciles open Detail and preserves dirty Working State`, async ({ page }) => {
  test.setTimeout(120_000);
  const width = platform === 'desktop' ? 1440 : 390;
  const height = platform === 'desktop' ? 900 : 844;
  await emulatePlatform(page, platform, width, height);
  await seedAuthenticatedSession(page);
  await page.setViewportSize({ width, height });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();

  const fixture = await seedHamperFixture(page);
  await page.locator('.seasonal-launcher--tet').click();
  await expect(page.locator('.seasonal-page--tet')).toBeVisible();
  await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
  await page.locator('.hamper-capability--display').click();
  await expect(page.locator('.display-hamper')).toBeVisible();

  await page.getByRole('button', { name: 'Mở các giỏ đã cất' }).click();
  const sessions = page.getByRole('dialog', { name: 'Các giỏ đã cất', exact: true });
  await sessions.getByRole('button', { name: /Tiếp tục giỏ này/ }).click();
  const basket = page.locator('.display-hamper-basket');
  await expect(basket).toBeVisible();
  await basket.locator('.display-hamper-basket__summary').click();
  await basket.getByRole('button', { name: 'Tăng số lượng ' + fixture.productName }).click();
  await expect(basket).toContainText('1 mặt hàng · 2 đơn vị');
  await basket.locator('.display-hamper-basket__summary').click();
  await expect(basket.locator('.display-hamper-basket__summary')).toHaveAttribute('aria-expanded', 'false');

  const search = page.getByRole('textbox', { name: 'Tìm sản phẩm' });
  await search.fill('HMP PHASE 2B PRODUCT');
  const result = page.locator('.display-hamper__result[data-display-result-id="gold:00012345"]');
  await expect(result).toBeVisible();
  await result.hover();
  if (platform === 'mobile') {
    const mobileHoverTransform = await result.evaluate((element) => getComputedStyle(element).transform);
    expect(mobileHoverTransform, 'Mobile Search hover must preserve the result hit-target geometry').toBe('none');
  }
  await settleSearchResultInteraction(page, result, result);

  const detail = page.getByRole('dialog', { name: fixture.productName });
  await expect(detail).toBeVisible();
  await expect(detail).toContainText('80.000 ₫');
  const disclosure = detail.locator('.display-hamper__detail-disclosure');
  await expect(disclosure).toBeVisible();
  await expect(disclosure).not.toHaveAttribute('open', '');
  await expect(detail.getByRole('button', { name: 'Thêm vào Giỏ Hamper' })).toBeVisible();
  await disclosure.locator(':scope > summary').click();
  await expect(disclosure).toHaveAttribute('open', '');
  await expect(detail.getByRole('button', { name: 'Thêm vào Giỏ Hamper' })).toBeVisible();
  const disclosureMotion = await disclosure.evaluate((element) => {
    const style = getComputedStyle(element.querySelector(':scope > summary')!);
    return { transitionDuration: style.transitionDuration, supportsIntrinsicSize: CSS.supports('interpolate-size: allow-keywords') };
  });
  expect(disclosureMotion.transitionDuration).not.toBe('0s');
  expect(disclosureMotion.supportsIntrinsicSize).toBe(true);
  await disclosure.locator(':scope > summary').click();
  await expect(disclosure).not.toHaveAttribute('open', '');

  // Publish a new valid Seasonal snapshot while Detail and a dirty Working Session are active.
  await page.evaluate(async ({ userId }) => {
    const seasonal = await import(/* @vite-ignore */ '/src/features/seasonal/data/seasonalCatalogCache.ts');
    const rows = seasonal.parseSeasonalCatalogRows([
      ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'],
      ['FIXTURE', '00012345', 'HMP PHASE 2B PRODUCT', '8931234567890', '8', '100000', '2026-12-19', 'Updated source while Detail remains open', '', '', 'SPOT: 75.000'],
      ['FIXTURE', '00012346', 'HMP PHASE 2B SECOND PRODUCT', '8931234567891', '7', '50000', '2026-12-19', 'Second fixture row retained', '', '', 'THƯỜNG: 50.000'],
    ]);
    await seasonal.commitSeasonalCatalogCache({
      source: {
        moduleId: 'dataset:ton-gia',
        datasetId: 'ton-gia',
        releaseId: 'hmp-phase2b-fixture-r2',
        snapshotDate: '2026-12-19',
        cachedAt: '2026-12-19T08:10:00.000Z',
        commitId: 'hmp-phase2b-fixture-commit-r2',
        schemaVersion: '1',
        data: { fixture: 'hamper-phase2b-r2' },
      },
      products: rows,
    });
    // The low-level cache commit is storage-only. The Seasonal processor emits this
    // invalidation only after its authoritative source-to-derived commit completes.
    window.dispatchEvent(new CustomEvent(seasonal.SEASONAL_DERIVED_CACHE_UPDATED_EVENT, {
      detail: { datasetId: 'ton-gia', releaseId: 'hmp-phase2b-fixture-r2' },
    }));
    return userId;
  }, { userId: fixture.userId });

  await expect.poll(async () => page.evaluate(async () => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    return (await display.getDisplayCatalogSnapshot())?.meta.sourceReleaseId ?? null;
  })).toBe('hmp-phase2b-fixture-r2');
  await expect(detail).toBeVisible();
  await expect(detail).toContainText('75.000 ₫');
  await expect(search).toHaveValue('HMP PHASE 2B PRODUCT');

  await expect.poll(async () => page.evaluate(async (userId) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const state = await display.readDisplayActiveWorkingState(userId);
    return state ? {
      sessionId: state.sessionId,
      quantity: state.lines[0]?.quantity ?? 0,
      appliedUnitPrice: state.lines[0]?.appliedUnitPrice ?? null,
      sourceMissing: state.lines[0]?.sourceMissing ?? false,
    } : null;
  }, fixture.userId)).toEqual({
    sessionId: fixture.sessionId,
    quantity: 2,
    appliedUnitPrice: 75_000,
    sourceMissing: false,
  });

  // Remove the selected source row in a later valid release. Detail must remain open but Add becomes unavailable.
  await page.evaluate(async () => {
    const seasonal = await import(/* @vite-ignore */ '/src/features/seasonal/data/seasonalCatalogCache.ts');
    const rows = seasonal.parseSeasonalCatalogRows([
      ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'],
      ['FIXTURE', '00012346', 'HMP PHASE 2B SECOND PRODUCT', '8931234567891', '7', '50000', '2026-12-19', 'Second fixture row retained', '', '', 'THƯỜNG: 50.000'],
    ]);
    await seasonal.commitSeasonalCatalogCache({
      source: {
        moduleId: 'dataset:ton-gia',
        datasetId: 'ton-gia',
        releaseId: 'hmp-phase2b-fixture-r3',
        snapshotDate: '2026-12-19',
        cachedAt: '2026-12-19T08:15:00.000Z',
        commitId: 'hmp-phase2b-fixture-commit-r3',
        schemaVersion: '1',
        data: { fixture: 'hamper-phase2b-r3' },
      },
      products: rows,
    });
    // Mirror the producer's post-commit event contract for the next valid release.
    window.dispatchEvent(new CustomEvent(seasonal.SEASONAL_DERIVED_CACHE_UPDATED_EVENT, {
      detail: { datasetId: 'ton-gia', releaseId: 'hmp-phase2b-fixture-r3' },
    }));
  });

  await expect.poll(async () => page.evaluate(async () => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    return (await display.getDisplayCatalogSnapshot())?.meta.sourceReleaseId ?? null;
  })).toBe('hmp-phase2b-fixture-r3');
  await expect(detail).toBeVisible();
  await expect(detail.getByRole('button', { name: 'Sản phẩm không còn trong danh sách' })).toBeDisabled();
  await expect(search).toHaveValue('HMP PHASE 2B PRODUCT');

  await expect.poll(async () => page.evaluate(async (userId) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const state = await display.readDisplayActiveWorkingState(userId);
    return state ? {
      sessionId: state.sessionId,
      quantity: state.lines[0]?.quantity ?? 0,
      sourceMissing: state.lines[0]?.sourceMissing ?? false,
      rowId: state.lines[0]?.rowId ?? null,
    } : null;
  }, fixture.userId)).toEqual({
    sessionId: fixture.sessionId,
    quantity: 2,
    sourceMissing: true,
    rowId: fixture.rowId,
  });

  // The source row no longer exists. Escape must return focus to persistent Search.
  await page.keyboard.press('Escape');
  await expect(detail).toHaveCount(0);
  await expect(search).toBeFocused();
  await expect.poll(async () => page.evaluate(async (userId) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const state = await display.readDisplayActiveWorkingState(userId);
    return state ? { sessionId: state.sessionId, quantity: state.lines[0]?.quantity ?? 0, sourceMissing: state.lines[0]?.sourceMissing ?? false } : null;
  }, fixture.userId)).toEqual({ sessionId: fixture.sessionId, quantity: 2, sourceMissing: true });
 });
}



for (const platform of ['desktop', 'mobile'] as const) {
 test(`Hamper Search Quick Add separates stock status from Add eligibility on ${platform}`, async ({ page }) => {
  test.setTimeout(120_000);
  const width = platform === 'desktop' ? 1440 : 390;
  const height = platform === 'desktop' ? 900 : 844;
  await emulatePlatform(page, platform, width, height);
  await seedAuthenticatedSession(page);
  await page.setViewportSize({ width, height });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();

  const userId = authTestProfiles.owner.userId;
  await page.evaluate(async ({ userId }) => {
    const seasonal = await import(/* @vite-ignore */ '/src/features/seasonal/data/seasonalCatalogCache.ts');
    const rows = seasonal.parseSeasonalCatalogRows([
      ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'],
      ['FIXTURE', '00099101', 'HMP ELIGIBILITY ZERO STOCK', '8939910100001', '0', '25000', '2026-12-19', 'Known zero stock', '', '', 'THƯỜNG: 25.000'],
      ['FIXTURE', '00099102', 'HMP ELIGIBILITY UNKNOWN STOCK', '8939910200001', '', '26000', '2026-12-19', 'Unknown stock', '', '', 'THƯỜNG: 26.000'],
      ['FIXTURE', '00099104', 'HMP ELIGIBILITY STALE STOCK', '8939910400001', '5', '28000', '2026-12-19', 'Stock changes after render', '', '', 'THƯỜNG: 28.000'],
      ['FIXTURE', '00099105', 'HMP ELIGIBILITY NEGATIVE STOCK', '8939910500001', '-2', '29000', '2026-12-19', 'Negative stock', '', '', 'THƯỜNG: 29.000'],
      ['FIXTURE', '00099103', 'HMP ELIGIBILITY AMBIGUOUS A', '8939910300001', '5', '27000', '2026-12-19', 'Ambiguous identity A', '', '', 'THƯỜNG: 27.000'],
      ['FIXTURE', '00099103', 'HMP ELIGIBILITY AMBIGUOUS B', '8939910300001', '5', '27000', '2026-12-19', 'Ambiguous identity B', '', '', 'THƯỜNG: 27.000'],
    ]);
    await seasonal.commitSeasonalCatalogCache({
      source: {
        moduleId: 'dataset:ton-gia',
        datasetId: 'ton-gia',
        releaseId: 'hmp-eligibility-fixture-r1',
        snapshotDate: '2026-12-19',
        cachedAt: '2026-12-19T09:00:00.000Z',
        commitId: 'hmp-eligibility-fixture-commit-r1',
        schemaVersion: '1',
        data: { fixture: 'hamper-quick-add-eligibility' },
      },
      products: rows,
    });
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    await display.reconcileDisplayCatalog();
    const catalog = await display.getDisplayCatalogSnapshot();
    if (!catalog || catalog.meta.sourceReleaseId !== 'hmp-eligibility-fixture-r1') {
      throw new Error('Eligibility fixture was not committed and read back.');
    }
    const unknown = catalog.products.find((row: { goldcode: string }) => row.goldcode === '00099102');
    const ambiguous = catalog.products.filter((row: { goldcode: string }) => row.goldcode === '00099103');
    const zero = catalog.products.find((row: { goldcode: string }) => row.goldcode === '00099101');
    if (!unknown || unknown.stock !== null || !zero || zero.stock !== 0
      || ambiguous.length !== 2 || ambiguous.some((row: { identityAmbiguous: boolean }) => !row.identityAmbiguous)) {
      throw new Error('Eligibility fixture did not produce the expected stock/identity states.');
    }
    return userId;
  }, { userId });

  await page.locator('.seasonal-launcher--tet').click();
  await expect(page.locator('.seasonal-page--tet')).toBeVisible();
  await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
  await page.locator('.hamper-capability--display').click();
  await expect(page.locator('.display-hamper')).toHaveAttribute('aria-busy', 'false');

  const search = page.getByRole('textbox', { name: 'Tìm sản phẩm' });
  await search.fill('HMP ELIGIBILITY');
  const zero = page.locator('.display-hamper__result').filter({ hasText: 'HMP ELIGIBILITY ZERO STOCK' });
  const unknown = page.locator('.display-hamper__result').filter({ hasText: 'HMP ELIGIBILITY UNKNOWN STOCK' });
  const ambiguousA = page.locator('.display-hamper__result').filter({ hasText: 'HMP ELIGIBILITY AMBIGUOUS A' });
  const ambiguousB = page.locator('.display-hamper__result').filter({ hasText: 'HMP ELIGIBILITY AMBIGUOUS B' });
  const stale = page.locator('.display-hamper__result').filter({ hasText: 'HMP ELIGIBILITY STALE STOCK' });
  const negative = page.locator('.display-hamper__result').filter({ hasText: 'HMP ELIGIBILITY NEGATIVE STOCK' });
  await expect(zero).toBeVisible();
  await expect(unknown).toBeVisible();
  await expect(ambiguousA).toBeVisible();
  await expect(ambiguousB).toBeVisible();
  await expect(stale).toBeVisible();
  await expect(negative).toBeVisible();

  const addZero = zero.getByRole('button', { name: 'Thêm HMP ELIGIBILITY ZERO STOCK vào giỏ' });
  const addNegative = negative.getByRole('button', { name: 'Thêm HMP ELIGIBILITY NEGATIVE STOCK vào giỏ' });
  await expect(zero.locator('[data-display-stock-value]')).toContainText('Hết hàng');
  await expect(negative.locator('[data-display-stock-value]')).toContainText('Hết hàng');
  await expect(addZero).toBeEnabled();
  await expect(addNegative).toBeEnabled();
  await addZero.click();
  await expect.poll(async () => page.evaluate(async (userId) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const state = await display.readDisplayActiveWorkingState(userId);
    return state?.lines.find((line: { goldcode: string }) => line.goldcode === '00099101')?.stockAtSelection ?? null;
  }, userId)).toBe(0);
  await zero.locator('.display-search-result__name').click();
  const detailAdd = page.getByRole('button', { name: 'Thêm vào Giỏ Hamper' });
  await expect(detailAdd).toBeEnabled();
  await detailAdd.click();
  await expect.poll(async () => page.evaluate(async (userId) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const state = await display.readDisplayActiveWorkingState(userId);
    return state?.lines.find((line: { goldcode: string }) => line.goldcode === '00099101')?.quantity ?? 0;
  }, userId)).toBe(2);
  // Working State can become durable before the 210ms Detail exit finishes.
  // Wait for the overlay owner to unmount before targeting a Search Quick Add;
  // otherwise the transitioning backdrop can intercept the next pointer press.
  await expect(page.locator('.display-hamper__detail-backdrop')).toHaveCount(0);
  await addNegative.click();
  await expect.poll(async () => page.evaluate(async (userId) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const state = await display.readDisplayActiveWorkingState(userId);
    return state?.lines.find((line: { goldcode: string }) => line.goldcode === '00099105')?.stockAtSelection ?? null;
  }, userId)).toBe(-2);
  await expect(ambiguousA.getByRole('button', { name: 'Thêm HMP ELIGIBILITY AMBIGUOUS A vào giỏ' })).toBeDisabled();
  await expect(ambiguousB.getByRole('button', { name: 'Thêm HMP ELIGIBILITY AMBIGUOUS B vào giỏ' })).toBeDisabled();
  // Keep the rendered result deliberately stale while the authoritative
  // Seasonal source advances to zero stock. Add remains valid planned demand,
  // but the Workspace must capture the current source facts at action time.
  await expect(stale.getByRole('button', { name: 'Thêm HMP ELIGIBILITY STALE STOCK vào giỏ' })).toBeEnabled();
  await page.evaluate(async () => {
    const seasonal = await import(/* @vite-ignore */ '/src/features/seasonal/data/seasonalCatalogCache.ts');
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const rows = seasonal.parseSeasonalCatalogRows([
      ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'],
      ['FIXTURE', '00099101', 'HMP ELIGIBILITY ZERO STOCK', '8939910100001', '0', '25000', '2026-12-19', 'Known zero stock', '', '', 'THƯỜNG: 25.000'],
      ['FIXTURE', '00099102', 'HMP ELIGIBILITY UNKNOWN STOCK', '8939910200001', '', '26000', '2026-12-19', 'Unknown stock', '', '', 'THƯỜNG: 26.000'],
      ['FIXTURE', '00099103', 'HMP ELIGIBILITY AMBIGUOUS A', '8939910300001', '5', '27000', '2026-12-19', 'Ambiguous identity A', '', '', 'THƯỜNG: 27.000'],
      ['FIXTURE', '00099103', 'HMP ELIGIBILITY AMBIGUOUS B', '8939910300001', '5', '27000', '2026-12-19', 'Ambiguous identity B', '', '', 'THƯỜNG: 27.000'],
      ['FIXTURE', '00099104', 'HMP ELIGIBILITY STALE STOCK', '8939910400001', '0', '28000', '2026-12-19', 'Stock changed after render', '', '', 'THƯỜNG: 28.000'],
      ['FIXTURE', '00099105', 'HMP ELIGIBILITY NEGATIVE STOCK', '8939910500001', '-2', '29000', '2026-12-19', 'Negative stock', '', '', 'THƯỜNG: 29.000'],
    ]);
    await seasonal.commitSeasonalCatalogCache({
      source: {
        moduleId: 'dataset:ton-gia', datasetId: 'ton-gia',
        releaseId: 'hmp-eligibility-fixture-r2', snapshotDate: '2026-12-19',
        publishedAt: '2026-12-19T10:00:00.000Z', cachedAt: '2026-12-19T10:00:00.000Z',
        commitId: 'hmp-eligibility-fixture-commit-r2', schemaVersion: '1',
        data: { fixture: 'hamper-quick-add-eligibility-r2' },
      },
      products: rows,
    });
    // Keep the Display projection/rendered Search result on its prior positive-stock
    // snapshot. Only the authoritative Seasonal source cache advances here.
    // The Workspace Add command must reconcile that source at action time.
  });
  const staleAdd = stale.getByRole('button', { name: 'Thêm HMP ELIGIBILITY STALE STOCK vào giỏ' });
  await expect(staleAdd).toBeEnabled();
  await staleAdd.click();
  await expect.poll(async () => page.evaluate(async (userId) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const state = await display.readDisplayActiveWorkingState(userId);
    const line = state?.lines.find((item: { goldcode: string }) => item.goldcode === '00099104');
    const latest = line ? await display.getLatestDisplayProduct(line.rowId) : undefined;
    return {
      latestStock: latest?.stock ?? null,
      wasAdded: Boolean(line),
      stockAtSelection: line?.stockAtSelection ?? null,
    };
  }, userId)).toEqual({ latestStock: 0, wasAdded: true, stockAtSelection: 0 });
  // The successful Add triggers catalog reconciliation; the stale Search row may be removed or re-rendered.
  // The persisted Working Line above is the contract: it records stockAtSelection=0 from the latest source.

  const addUnknown = unknown.getByRole('button', { name: 'Thêm HMP ELIGIBILITY UNKNOWN STOCK vào giỏ' });
  await expect(unknown.locator('[data-display-stock-value]')).toContainText('Tồn chưa rõ');
  await expect(addUnknown).toBeEnabled();
  await addUnknown.click();

  const persisted = await expect.poll(async () => page.evaluate(async (userId) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const state = await display.readDisplayActiveWorkingState(userId);
    const line = state?.lines.find((item: { goldcode: string }) => item.goldcode === '00099102');
    return line ? { quantity: line.quantity, stockAtSelection: line.stockAtSelection, sessionId: state.sessionId } : null;
  }, userId)).toEqual({ quantity: 1, stockAtSelection: null, sessionId: expect.any(String) });
  void persisted;
 });
}



for (const platform of ['desktop', 'mobile'] as const) {
test(`Hamper ${platform} no-Customer Review preserves an uncertain Save and handles a definitive timeout rejection`, async ({ page }) => {
  const viewport = platform === 'desktop' ? { width: 1440, height: 900 } : { width: 390, height: 844 };
  await emulatePlatform(page, platform, viewport.width, viewport.height);
  await seedAuthenticatedSession(page);
  await page.setViewportSize(viewport);
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();

  const rpcCorsHeaders = {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'apikey, authorization, content-type, x-client-info, accept-profile, content-profile, prefer',
  };
  const saveRequests: Record<string, unknown>[] = [];
  await page.route('**/rest/v1/rpc/save_hamper_context', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: rpcCorsHeaders });
      return;
    }
    saveRequests.push(route.request().postDataJSON() as Record<string, unknown>);
    if (saveRequests.length === 1) {
      // A dropped response is genuinely ambiguous: the client must retain the
      // same idempotency key and expose explicit reconciliation, not create anew.
      await route.abort('connectionreset');
      return;
    }
    // The retry receives a definitive PostgreSQL statement-timeout rejection.
    await route.fulfill({
      status: 500,
      headers: rpcCorsHeaders,
      contentType: 'application/json',
      body: JSON.stringify({ code: '57014', message: 'canceling statement due to statement timeout', details: null, hint: null }),
    });
  });
  await page.route('**/rest/v1/rpc/get_hamper_mutation_result', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: rpcCorsHeaders });
      return;
    }
    await route.fulfill({ status: 200, headers: rpcCorsHeaders, contentType: 'application/json', body: 'null' });
  });

  const fixture = await seedHamperFixture(page, 2);
  await page.locator('.seasonal-launcher--tet').click();
  await expect(page.locator('.seasonal-page--tet')).toBeVisible();
  await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
  await page.locator('.hamper-capability--display').click();
  await expect(page.locator('.display-hamper')).toBeVisible();
  await page.getByRole('button', { name: 'Mở các giỏ đã cất' }).click();
  const sessions = page.getByRole('dialog', { name: 'Các giỏ đã cất', exact: true });
  await sessions.getByRole('button', { name: /Tiếp tục giỏ này/ }).click();

  const basket = page.locator('.display-hamper-basket');
  await expect(basket).toBeVisible();
  await basket.locator('.display-hamper-basket__summary').click();
  await basket.getByRole('button', { name: 'Rà soát giỏ' }).click();
  const review = page.getByRole('dialog', { name: 'Rà soát Giỏ Hamper' });
  await expect(review).toBeVisible();
  await expect(review).toContainText(fixture.productName);
  const routing = review.locator('[data-review-customer-state="none"]');
  await expect(routing).toBeVisible();
  await expect(routing).toHaveAttribute('data-review-route', 'no-customer-new-context');
  await expect(routing).toContainText('Chưa chọn');
  await expect(routing).toContainText('Bạn vẫn có thể lưu đơn Hamper mà không cần gắn khách hàng.');
  await expect(routing).toContainText('Không bắt buộc · Có thể chọn khách đã lưu');
  await expect(review.getByRole('button', { name: 'Lưu Hamper' })).toBeEnabled();

  const quantity = review.locator('.display-hamper__review-quantity-stepper');
  await expect(quantity).toBeVisible();
  await quantity.getByRole('button', { name: /Tăng số lượng/ }).click();
  await expect(quantity.locator('strong')).toHaveText('2');

  await review.getByRole('button', { name: 'Lưu Hamper' }).click();
  await expect(review.getByRole('button', { name: 'Kiểm tra lần lưu trước' })).toBeVisible();
  await expect(review).toContainText('Chưa xác định được kết quả lưu');
  await expect.poll(() => saveRequests.length).toBe(1);
  expect(saveRequests[0].p_operation).toBe('create');
  expect(saveRequests[0].p_context_id).toBeNull();
  expect((saveRequests[0].p_payload as Record<string, unknown>).customerId).toBeNull();
  expect((saveRequests[0].p_payload as Record<string, unknown>).customer).toBeUndefined();

  // The pending command freezes the local composition, but it does not trap
  // the employee in the Review modal or permit edits underneath that command.
  await review.getByRole('button', { name: 'Quay lại Giỏ Hamper' }).click();
  await expect(review).toHaveCount(0);
  await expect(page.locator('.display-hamper__search input')).toBeDisabled();
  await expect(basket.locator('.display-hamper-basket__line-actions button').first()).toBeDisabled();

  await basket.getByRole('button', { name: 'Rà soát giỏ' }).click();
  const reopenedReview = page.getByRole('dialog', { name: 'Rà soát Giỏ Hamper' });
  await expect(reopenedReview).toBeVisible();
  await expect(reopenedReview.getByRole('button', { name: 'Kiểm tra lần lưu trước' })).toBeVisible();
  await reopenedReview.getByRole('button', { name: 'Kiểm tra lần lưu trước' }).click();
  await expect.poll(() => saveRequests.length).toBe(2);
  expect(saveRequests[1].p_request_id).toBe(saveRequests[0].p_request_id);
  expect(saveRequests[1].p_payload).toEqual(saveRequests[0].p_payload);
  await expect(reopenedReview.getByRole('button', { name: 'Thử lưu lại' })).toBeVisible();
  await expect(reopenedReview).toContainText('Máy chủ đã hủy giao dịch');
  await expect(reopenedReview.getByRole('button', { name: 'Kiểm tra lần lưu trước' })).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Tìm sản phẩm' })).toBeEnabled();
  await expect(basket.locator('.display-hamper-basket__line-actions button').first()).toBeEnabled();
  const pendingIntent = await page.evaluate(async ({ userId, sessionId }) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    return display.readDisplayPendingCommitIntent(userId, sessionId);
  }, { userId: fixture.userId, sessionId: fixture.sessionId });
  expect(pendingIntent, 'A definitive SQLSTATE 57014 rejection clears only the pending Save intent').toBeNull();
  await reopenedReview.getByRole('button', { name: 'Quay lại Giỏ Hamper' }).click();
  await expect(reopenedReview).toHaveCount(0);
});
}

test('A fresh Hamper pick reuses an existing Customer without merging prior orders', async ({ page }) => {
  test.setTimeout(120_000);
  const rpcCorsHeaders = {
    'access-control-allow-origin': '*',
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'apikey, authorization, content-type, x-client-info, accept-profile, content-profile, prefer',
  };
  await page.route('**/rest/v1/rpc/search_hamper_customers', async (route) => {
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: rpcCorsHeaders });
      return;
    }
    await route.fulfill({
      status: 200,
      headers: rpcCorsHeaders,
      contentType: 'application/json',
      body: JSON.stringify({ customers: [{
        id: '50000000-0000-4000-8000-000000000001',
        customerName: 'Review Fixture Customer',
        customerPhone: '0912345678',
      }] }),
    });
  });
  let priorOrderLookups = 0;
  await page.route('**/rest/v1/rpc/get_hamper_customer_contexts', async (route) => {
    priorOrderLookups += 1;
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers: rpcCorsHeaders });
      return;
    }
    await route.fulfill({
      status: 200,
      headers: rpcCorsHeaders,
      contentType: 'application/json',
      body: JSON.stringify({ contexts: [{
        contextId: '60000000-0000-4000-8000-000000000001',
        contextLabel: 'Đơn Hamper tháng 12',
        requestedHamperQuantity: 2,
        budgetPerHamper: 150000,
        giftSetCount: 1,
        physicalHamperCount: 2,
        productLineCount: 4,
        revision: 3,
        createdAt: '2026-12-20T08:00:00.000Z',
        updatedAt: '2026-12-30T08:00:00.000Z',
      }] }),
    });
  });

  await emulatePlatform(page, 'desktop', 1440, 900);
  await seedAuthenticatedSession(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();

  const fixture = await seedHamperFixture(page, 2);
  await page.locator('.seasonal-launcher--tet').click();
  await expect(page.locator('.seasonal-page--tet')).toBeVisible();
  await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
  await page.locator('.hamper-capability--display').click();
  await expect(page.locator('.display-hamper')).toBeVisible();
  await page.getByRole('button', { name: 'Mở các giỏ đã cất' }).click();
  const sessions = page.getByRole('dialog', { name: 'Các giỏ đã cất', exact: true });
  await sessions.getByRole('button', { name: /Tiếp tục giỏ này/ }).click();

  const basket = page.locator('.display-hamper-basket');
  await expect(basket).toBeVisible();
  await basket.locator('.display-hamper-basket__summary').click();
  await basket.getByRole('button', { name: 'Rà soát giỏ' }).click();
  const review = page.getByRole('dialog', { name: 'Rà soát Giỏ Hamper' });
  await expect(review).toBeVisible();
  const routing = review.locator('[data-review-customer-state="none"]');
  await routing.getByPlaceholder('Tên khách hoặc số điện thoại').fill('0912345678');
  await routing.getByRole('button', { name: /^Tìm$/ }).click();
  await routing.getByRole('button', { name: /Review Fixture Customer/ }).click();

  const selected = review.locator('[data-review-customer-state="existing"]');
  await expect(selected).toBeVisible();
  await expect(selected).toHaveAttribute('data-review-route', 'existing-customer-new-context');
  await expect(review.getByRole('button', { name: 'Lưu Hamper' })).toBeEnabled();
  await expect(selected).toContainText('Đơn này được lưu riêng cho lần chuẩn bị hiện tại.');
  await expect(review).toContainText(fixture.productName);
  await expect.poll(() => priorOrderLookups).toBe(0);

  await selected.getByRole('button', { name: 'Bỏ chọn khách hàng' }).click();
  const noCustomer = review.locator('[data-review-customer-state="none"]');
  await noCustomer.getByRole('button', { name: /Nhập khách hàng mới/ }).click();
  const newCustomer = review.locator('[data-review-customer-state="new"]');
  await expect(newCustomer).toHaveAttribute('data-review-route', 'new-customer-new-context');
  await expect(review.getByRole('button', { name: 'Lưu Hamper' })).toBeDisabled();
  await newCustomer.getByLabel('Tên khách hàng').fill('Khách hàng tạo mới');
  await expect(review.getByRole('button', { name: 'Lưu Hamper' })).toBeEnabled();
  await expect(review).toContainText(fixture.productName);
});

test('Hamper Review binds shortage acknowledgement to the exact Seasonal snapshot on Desktop', async ({ page }) => {
  test.setTimeout(120_000);
  await emulatePlatform(page, 'desktop', 1440, 900);
  await seedAuthenticatedSession(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();

  const fixture = await seedHamperFixture(page, 2, { primary: '0' });
  await page.locator('.seasonal-launcher--tet').click();
  await expect(page.locator('.seasonal-page--tet')).toBeVisible();
  await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
  await page.locator('.hamper-capability--display').click();
  await expect(page.locator('.display-hamper')).toBeVisible();
  await page.getByRole('button', { name: 'Mở các giỏ đã cất' }).click();
  const sessions = page.getByRole('dialog', { name: 'Các giỏ đã cất', exact: true });
  await sessions.getByRole('button', { name: /Tiếp tục giỏ này/ }).click();

  const basket = page.locator('.display-hamper-basket');
  await expect(basket).toBeVisible();
  await basket.locator('.display-hamper-basket__summary').click();
  await basket.getByRole('button', { name: 'Rà soát giỏ' }).click();
  const review = page.getByRole('dialog', { name: 'Rà soát Giỏ Hamper' });
  const shortage = review.locator('[data-review-stock-state="shortage"]');
  await expect(shortage).toBeVisible();
  await expect(shortage).toContainText('Còn 0 · Cần 1 · Thiếu 1');
  await expect(shortage).toHaveAttribute('data-review-stock-release', fixture.releaseId);
  const acknowledgement = shortage.getByRole('checkbox');
  await expect(acknowledgement).not.toBeChecked();
  await acknowledgement.check();
  await expect(acknowledgement).toBeChecked();
  await expect(review.getByRole('button', { name: 'Lưu Hamper' })).toBeEnabled();

  await page.evaluate(async () => {
    const seasonal = await import(/* @vite-ignore */ '/src/features/seasonal/data/seasonalCatalogCache.ts');
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    // Keep every source row byte-for-byte identical. Only the release identity changes,
    // so this test proves snapshot-bound acknowledgement invalidation rather than a
    // simultaneous source-fingerprint mismatch.
    const currentSnapshot = await seasonal.getSeasonalCatalogSnapshot();
    if (!currentSnapshot) throw new Error('Seasonal fixture snapshot is missing before release rollover.');
    await seasonal.commitSeasonalCatalogCache({
      source: {
        moduleId: 'dataset:ton-gia', datasetId: 'ton-gia',
        releaseId: 'hmp-r1-review-fixture-r2', snapshotDate: '2026-12-19',
        cachedAt: '2026-12-19T11:00:00.000Z',
        commitId: 'hmp-r1-review-fixture-commit-r2', schemaVersion: '1',
        data: { fixture: 'hamper-review-stock-r2' },
      },
      products: currentSnapshot.products,
    });
    const reconciled = await display.reconcileDisplayCatalog();
    const displaySnapshot = await display.getDisplayCatalogSnapshot();
    if (!reconciled || displaySnapshot?.meta.sourceReleaseId !== 'hmp-r1-review-fixture-r2') {
      throw new Error('Display projection did not verify the new Seasonal release before Review assertion.');
    }
  });
  await expect.poll(() => shortage.getAttribute('data-review-stock-release')).toBe('hmp-r1-review-fixture-r2');
  await expect(shortage).toContainText('Còn 0 · Cần 1 · Thiếu 1');
  await expect(shortage.getByRole('checkbox')).not.toBeChecked();

  // Keep release/date and product rows unchanged, but advance the upstream
  // commit identity. The complete Display provenance must start a new
  // acknowledgement cycle even when the visible release label is unchanged.
  await page.evaluate(async () => {
    const seasonal = await import(/* @vite-ignore */ '/src/features/seasonal/data/seasonalCatalogCache.ts');
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const currentSnapshot = await seasonal.getSeasonalCatalogSnapshot();
    if (!currentSnapshot) throw new Error('Seasonal fixture snapshot is missing before provenance-only refresh.');
    await seasonal.commitSeasonalCatalogCache({
      source: {
        moduleId: 'dataset:ton-gia', datasetId: 'ton-gia',
        releaseId: 'hmp-r1-review-fixture-r2', snapshotDate: '2026-12-19',
        cachedAt: '2026-12-19T11:05:00.000Z',
        commitId: 'hmp-r1-review-fixture-commit-r2b', schemaVersion: '1',
        data: { fixture: 'hamper-review-stock-r2-provenance-refresh' },
      },
      products: currentSnapshot.products,
    });
    const reconciled = await display.reconcileDisplayCatalog();
    const displaySnapshot = await display.getDisplayCatalogSnapshot();
    if (!reconciled || displaySnapshot?.meta.sourceReleaseId !== 'hmp-r1-review-fixture-r2'
      || displaySnapshot.meta.sourceCommitId !== 'hmp-r1-review-fixture-commit-r2b') {
      throw new Error('Display projection did not commit the provenance-only refresh.');
    }
  });
  await expect.poll(() => shortage.getAttribute('data-review-stock-release')).toBe('hmp-r1-review-fixture-r2');
  await expect(shortage.getByRole('checkbox')).not.toBeChecked();
});

test('Hamper Review allows explicit acknowledgement of identified unknown stock', async ({ page }) => {
  test.setTimeout(120_000);
  await emulatePlatform(page, 'desktop', 1440, 900);
  await seedAuthenticatedSession(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();
  await seedHamperFixture(page, 2, { primary: '' });
  await page.locator('.seasonal-launcher--tet').click();
  await expect(page.locator('.seasonal-page--tet')).toBeVisible();
  await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
  await page.locator('.hamper-capability--display').click();
  await expect(page.locator('.display-hamper')).toBeVisible();
  await page.getByRole('button', { name: 'Mở các giỏ đã cất' }).click();
  const sessions = page.getByRole('dialog', { name: 'Các giỏ đã cất', exact: true });
  await sessions.getByRole('button', { name: /Tiếp tục giỏ này/ }).click();
  const basket = page.locator('.display-hamper-basket');
  await expect(basket).toBeVisible();
  await basket.locator('.display-hamper-basket__summary').click();
  await basket.getByRole('button', { name: 'Rà soát giỏ' }).click();
  const review = page.getByRole('dialog', { name: 'Rà soát Giỏ Hamper' });
  const unknown = review.locator('[data-review-stock-state="unknown"]');
  await expect(unknown).toBeVisible();
  await expect(unknown).toContainText('Chưa rõ số lượng tồn');
  const acknowledgement = unknown.getByRole('checkbox');
  await expect(acknowledgement).toBeEnabled();
  await acknowledgement.check();
  await expect(acknowledgement).toBeChecked();
});

test('Hamper Review exposes shortage acknowledgement on Mobile', async ({ page }) => {
  test.setTimeout(120_000);
  await emulatePlatform(page, 'mobile', 390, 844);
  await seedAuthenticatedSession(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();

  const fixture = await seedHamperFixture(page, 2, { primary: '0', legacyCollectionState: true });
  await page.locator('.seasonal-launcher--tet').click();
  await expect(page.locator('.seasonal-page--tet')).toBeVisible();
  await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
  await page.locator('.hamper-capability--display').click();
  await expect(page.locator('.display-hamper')).toBeVisible();
  await page.getByRole('button', { name: 'Mở các giỏ đã cất' }).click();
  const sessions = page.getByRole('dialog', { name: 'Các giỏ đã cất', exact: true });
  await sessions.getByRole('button', { name: /Tiếp tục giỏ này/ }).click();

  const basket = page.locator('.display-hamper-basket');
  await expect(basket).toBeVisible();
  await expect.poll(() => page.evaluate(async (userId) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const state = await display.readDisplayActiveWorkingState(userId);
    return Boolean(state?.lines.some((line: { collectionState?: string }) =>
      Object.prototype.hasOwnProperty.call(line, 'collectionState')));
  }, fixture.userId)).toBe(false);
  await expect(basket).not.toContainText('Số liệu mới cho thấy sản phẩm đã hết hàng');
  await expect(basket.getByRole('button', { name: /Đã gom · Giữ lại/ })).toHaveCount(0);
  await basket.locator('.display-hamper-basket__summary').click();
  await basket.getByRole('button', { name: 'Rà soát giỏ' }).click();
  const review = page.getByRole('dialog', { name: 'Rà soát Giỏ Hamper' });
  await expect(review).toBeVisible();
  const shortage = review.locator('[data-review-stock-state="shortage"]');
  await expect(shortage).toBeVisible();
  await expect(shortage).toContainText('Còn 0 · Cần 1 · Thiếu 1');
  const acknowledgement = shortage.getByRole('checkbox');
  await expect(acknowledgement).not.toBeChecked();
  await acknowledgement.check();
  await expect(acknowledgement).toBeChecked();
  await expect(review.getByRole('button', { name: 'Lưu Hamper' })).toBeEnabled();
});

test('Hamper Mobile Detail separates a never-started session from an active Basket session', async ({ page }) => {
  test.setTimeout(90_000);
  await emulatePlatform(page, 'mobile', 390, 844);
  await seedAuthenticatedSession(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();

  const fixture = await seedHamperFixture(page, 37);
  // A catalog can exist without a Working Basket. This is a genuinely
  // never-started session, not an empty active Basket.
  await page.evaluate(async (userId) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    await display.clearDisplayActiveWorkingState(userId);
  }, fixture.userId);

  await page.locator('.seasonal-launcher--tet').click();
  await expect(page.locator('.seasonal-page--tet')).toBeVisible();
  await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
  await page.locator('.hamper-capability--display').click();
  await expect(page.locator('.display-hamper')).toBeVisible();

  const search = page.getByRole('textbox', { name: 'Tìm sản phẩm' });
  await search.fill('HMP PHASE 2B PRODUCT');
  const first = page.locator('.display-hamper__result[data-display-result-id="gold:00012345"]');
  await expect(first).toBeVisible();
  const priceComparison = first.locator('[data-price-reference]');
  await expect(priceComparison, 'Discounted result exposes one paired regular-price comparison').toBeVisible();
  const comparisonGeometry = await priceComparison.evaluate((element) => ({
    width: element.getBoundingClientRect().width,
    height: element.getBoundingClientRect().height,
    availableWidth: element.parentElement!.getBoundingClientRect().width,
    display: getComputedStyle(element).display,
    whiteSpace: getComputedStyle(element).whiteSpace,
  }));
  expect(comparisonGeometry.width, 'Price comparison remains inside the commercial price line').toBeLessThanOrEqual(comparisonGeometry.availableWidth + 1);
  expect(comparisonGeometry.height, 'Regular price and discount rate stay on one compact visual line').toBeLessThanOrEqual(26);
  // CSS Display blockifies inline-flex when this comparison is a flex item.
  expect(comparisonGeometry.display).toBe('flex');
  expect(comparisonGeometry.whiteSpace).toBe('nowrap');
  await expect(first.locator('.display-hamper__price-tag')).toBeVisible();
  await expect(first.locator('[data-program-tag-anchor]')).toContainText('SPOT');
  await expect(first.locator('.display-hamper__stock-quantity-tag')).toHaveText('12');
  await expect(first.locator('.display-hamper__stock-status')).toHaveText('Còn hàng');
  await settleSearchResultInteraction(page, first, first);

  let detail = page.getByRole('dialog', { name: fixture.productName });
  await expect(detail).toBeVisible();
  await expect(detail.locator('.display-hamper__detail-price-tag')).toBeVisible();
  await expect(detail.locator('.display-hamper__detail-program-tags')).toContainText('SPOT');
  await expect(detail.locator('.display-hamper__detail-stock .display-hamper__stock-quantity-tag')).toHaveText('12');
  await expect(detail.locator('.display-hamper__detail-stock strong')).toHaveText('Còn hàng');
  await settleDialogMotion(page, detail);
  const mobileCommercialAlignment = await detail.evaluate((dialog) => {
    const priceLabel = dialog.querySelector<HTMLElement>('.display-hamper__detail-price-value > span')!.getBoundingClientRect();
    const stock = dialog.querySelector<HTMLElement>('.display-hamper__detail-stock')!;
    const stockLabel = stock.querySelector<HTMLElement>(':scope > span:first-child')!.getBoundingClientRect();
    const state = stock.querySelector<HTMLElement>('.display-hamper__detail-stock-value')!;
    const stateLabel = state.querySelector<HTMLElement>('strong')!.getBoundingClientRect();
    const quantity = state.querySelector<HTMLElement>('.display-hamper__stock-quantity-tag')!.getBoundingClientRect();
    return {
      columnLabelDelta: Math.abs(priceLabel.top - stockLabel.top),
      stateLineCenterDelta: Math.abs((stateLabel.top + stateLabel.height / 2) - (quantity.top + quantity.height / 2)),
      stateLineHeight: state.getBoundingClientRect().height,
      stockColumnAlign: getComputedStyle(dialog.querySelector('.display-hamper__detail-price')!).alignItems,
    };
  });
  expect(mobileCommercialAlignment.columnLabelDelta, 'Mobile price and stock labels share the same top alignment').toBeLessThanOrEqual(2);
  expect(mobileCommercialAlignment.stateLineCenterDelta, 'Mobile stock state and quantity share a vertical centerline').toBeLessThanOrEqual(2);
  expect(mobileCommercialAlignment.stateLineHeight, 'Mobile stock state remains a compact single line').toBeLessThanOrEqual(30);
  expect(mobileCommercialAlignment.stockColumnAlign).toBe('start');
  // Geometry is a stable-state contract. The Mobile Sheet and its semantic
  // children have staggered entrance animations; getBoundingClientRect includes
  // their in-flight transforms and can report a temporary visual position
  // below the viewport even though the settled layout is correctly anchored.
  const standaloneSheet = detail.locator('.display-hamper__sheet');
  await expect.poll(async () => standaloneSheet.evaluate((sheet) => {
    const animations = sheet.getAnimations({ subtree: true });
    return animations.length > 0 && animations.every((animation) => animation.playState === 'finished');
  }), { timeout: 2_000 }).toBe(true);
  await expect(detail).toHaveAttribute('data-detail-has-basket', 'false');
  await expect(detail).toHaveAttribute('data-detail-basket-state', 'none');
  await expect(detail.locator('.display-hamper__detail-basket-rail')).toHaveCount(0);
  const standalone = await detail.evaluate((dialog) => {
    const sheet = dialog.querySelector<HTMLElement>('.display-hamper__sheet')!;
    const action = dialog.querySelector<HTMLElement>('.display-hamper__detail-add')!;
    const rect = sheet.getBoundingClientRect();
    return {
      sheetBottom: rect.bottom,
      sheetHeight: rect.height,
      actionBottom: action.getBoundingClientRect().bottom,
      viewportHeight: innerHeight,
      compositionGap: getComputedStyle(dialog.querySelector<HTMLElement>('.display-hamper__detail-layout--mobile')!).gap,
    };
  });
  expect(standalone.compositionGap).toBe('0px');
  expect(standalone.sheetBottom).toBeCloseTo(standalone.viewportHeight, 0);
  expect(standalone.sheetBottom - standalone.actionBottom).toBeLessThanOrEqual(72);
  expect(standalone.sheetHeight).toBeLessThan(standalone.viewportHeight * 0.8);

  // Opening product disclosure is an intentional Detail expansion, not a
  // small intrinsic-height increase that leaves the user scrolling a short
  // partial sheet. It promotes the standalone surface to the available screen.
  const standaloneDisclosure = detail.locator('.display-hamper__detail-disclosure');
  await expect(standaloneDisclosure).toHaveCount(1);
  await standaloneDisclosure.locator(':scope > summary').click();
  await expect(standaloneDisclosure).toHaveAttribute('open', '');
  const openingFlexMotion = await standaloneSheet.evaluate((sheet) => {
    const content = sheet.closest('.display-hamper__detail-content');
    const scrollContent = sheet.querySelector('.display-hamper__detail-scroll-content');
    return [content, sheet, scrollContent].filter(Boolean).some((element) =>
      element!.getAnimations().some((animation) =>
        animation instanceof CSSTransition && animation.transitionProperty === 'flex-grow'
          && Number(animation.effect?.getTiming().duration) >= 250));
  });
  expect(openingFlexMotion, 'Detail opening animates its surface allocation in the same direction as closing').toBe(true);
  await expect.poll(async () => standaloneSheet.evaluate((sheet) => sheet.getBoundingClientRect().top), {
    timeout: 2_000,
  }).toBeLessThanOrEqual(8);
  const expandedStandalone = await standaloneSheet.evaluate((sheet) => {
    const rect = sheet.getBoundingClientRect();
    return { top: rect.top, height: rect.height, bottom: rect.bottom, viewport: innerHeight };
  });
  expect(expandedStandalone.top, 'expanded standalone Detail reaches the available top edge').toBeLessThanOrEqual(8);
  expect(expandedStandalone.height, 'expanded standalone Detail becomes a full-height workspace').toBeGreaterThan(expandedStandalone.viewport * 0.9);
  expect(expandedStandalone.bottom).toBeCloseTo(expandedStandalone.viewport, 0);
  await standaloneDisclosure.locator(':scope > summary').click();
  await expect(standaloneDisclosure).not.toHaveAttribute('open', '');
  const closingFlexMotion = await standaloneSheet.evaluate((sheet) => {
    const content = sheet.closest('.display-hamper__detail-content');
    const scrollContent = sheet.querySelector('.display-hamper__detail-scroll-content');
    return [content, sheet, scrollContent].filter(Boolean).some((element) =>
      element!.getAnimations().some((animation) =>
        animation instanceof CSSTransition && animation.transitionProperty === 'flex-grow'
          && Number(animation.effect?.getTiming().duration) >= 250));
  });
  expect(closingFlexMotion, 'Detail closing animates its surface allocation').toBe(true);
  await expect.poll(async () => standaloneSheet.evaluate((sheet) => sheet.getBoundingClientRect().height))
    .toBeLessThan(standalone.viewportHeight * 0.8);

  // The first accepted line transitions the same workspace into an active
  // Basket session. Subsequent Detail opens must use the two-surface layout.
  await detail.getByRole('button', { name: 'Thêm vào Giỏ Hamper' }).click();
  await expect(detail).toHaveCount(0);
  const dock = page.locator('.display-hamper-basket[data-basket-platform="mobile"]');
  await expect(dock).toBeVisible();
  await expect(dock.locator('.display-hamper-basket__summary')).toContainText('1 mặt hàng');

  await search.fill('HMP PHASE 2B SECOND PRODUCT');
  const second = page.locator('.display-hamper__result').filter({ hasText: 'HMP PHASE 2B SECOND PRODUCT' });
  await expect(second).toBeVisible();
  await settleSearchResultInteraction(page, second, second);
  detail = page.getByRole('dialog', { name: 'HMP PHASE 2B SECOND PRODUCT' });
  await expect(detail).toBeVisible();
  await expect(detail).toHaveAttribute('data-detail-has-basket', 'true');
  await expect(detail).toHaveAttribute('data-detail-basket-state', 'active');
  // Active-session geometry is covered by the dedicated responsive composition test below.
});

test('Hamper Detail and Basket remain one bounded Mobile composition in portrait and landscape', async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  await emulatePlatform(page, 'mobile', 390, 844);
  await seedAuthenticatedSession(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();

  const fixture = await seedHamperFixture(page, 37);
  await page.locator('.seasonal-launcher--tet').click();
  await expect(page.locator('.seasonal-page--tet')).toBeVisible();
  await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
  await page.locator('.hamper-capability--display').click();
  await expect(page.locator('.display-hamper')).toBeVisible();
  await page.getByRole('button', { name: 'Mở các giỏ đã cất' }).click();
  const sessions = page.getByRole('dialog', { name: 'Các giỏ đã cất', exact: true });
  await sessions.getByRole('button', { name: /Tiếp tục giỏ này/ }).click();

  const search = page.getByRole('textbox', { name: 'Tìm sản phẩm' });
  await search.fill('HMP PHASE 2B PRODUCT');
  const result = page.locator('.display-hamper__result[data-display-result-id="gold:00012345"]');
  await expect(result).toBeVisible();
  await settleSearchResultInteraction(page, result, result);

  const detail = page.getByRole('dialog', { name: fixture.productName });
  await expect(detail).toBeVisible();
  const motion = await detail.locator('.display-hamper__sheet').evaluate((sheet) => {
    const animation = (selector: string) => {
      const element = sheet.querySelector<HTMLElement>(selector);
      return element ? getComputedStyle(element).animationName : 'missing';
    };
    return {
      productName: animation('[data-detail-motion="product-name"]'),
      identifier: animation('[data-detail-motion="code-value"]'),
      price: animation('[data-detail-motion="price-value"]'),
      stock: animation('[data-detail-motion="stock-state"]'),
      disclosure: (() => {
        const element = sheet.querySelector<HTMLElement>('.display-hamper__detail-disclosure');
        return element ? getComputedStyle(element).animationName : 'missing';
      })(),
      action: animation('[data-detail-motion="primary-action"]'),
    };
  });
  expect(motion.productName, 'Product name receives restrained typography motion').not.toBe('none');
  expect(motion.identifier, 'Product identifiers are addressable for data motion').not.toBe('none');
  expect(motion.price, 'Price value receives numeric emphasis').not.toBe('none');
  expect(motion.stock, 'Stock state receives its own availability signal').not.toBe('none');
  expect(motion.disclosure, 'Disclosure remains native and content-driven').toBe('none');
  expect(motion.action, 'Primary action receives a restrained readiness cue').not.toBe('none');
  const motionTiming = await detail.evaluate((dialog) => {
    const sheet = dialog.querySelector<HTMLElement>('.display-hamper__sheet')!;
    const name = sheet.querySelector<HTMLElement>('[data-detail-motion="product-name"]')!;
    const stock = sheet.querySelector<HTMLElement>('[data-detail-motion="stock-state"]')!;
    const toMilliseconds = (value: string) => {
      const amount = Number.parseFloat(value);
      return value.trim().endsWith('ms') ? amount : amount * 1000;
    };
    return {
      surfaceDurationMs: toMilliseconds(getComputedStyle(sheet).animationDuration),
      contentDelayMs: toMilliseconds(getComputedStyle(name).animationDelay),
      stockShadow: getComputedStyle(stock).boxShadow,
      stockBorderRadius: getComputedStyle(stock).borderRadius,
      stockBeforeContent: getComputedStyle(stock, '::before').content,
    };
  });
  expect(motionTiming.surfaceDurationMs, 'The Detail surface has its own entrance transition').toBeGreaterThan(0);
  expect(motionTiming.contentDelayMs, 'Semantic content waits for the surface transition')
    .toBeGreaterThanOrEqual(motionTiming.surfaceDurationMs);
  expect(motionTiming.stockShadow, 'Stock state does not use a rectangular halo').toBe('none');
  expect(motionTiming.stockBorderRadius, 'Positive stock remains plain text, not a card').toBe('0px');
  expect(motionTiming.stockBeforeContent, 'Stock state does not render a detached status dot').toBe('none');
  const basket = detail.locator('.display-hamper-basket');
  const originalBasketNode = await basket.evaluateHandle((node) => node);
  const summary = basket.locator('.display-hamper-basket__summary');
  await expect(basket).toBeVisible();
  // Geometry is measured only after BOTH surfaces finish their independent
  // entrance choreography. Waiting for the Sheet alone leaves the Basket's
  // 300ms WAAPI translateY/scale animation active; at 320x568 that transient
  // visual offset is incorrectly measured as extra inter-surface spacing.
  await Promise.all([
    detail.locator('.display-hamper__sheet').evaluate(async (element) => {
      await Promise.all(element.getAnimations().map((animation) => animation.finished.catch(() => undefined)));
    }),
    basket.evaluate(async (element) => {
      await Promise.all(element.getAnimations().map((animation) => animation.finished.catch(() => undefined)));
    }),
  ]);

  // Simulate the non-fullscreen app viewport: system UI owns top and bottom safe areas.
  const safeArea = { top: 24, bottom: 16 };
  await page.locator('.display-hamper__detail-backdrop').evaluate((element, insets) => {
    const backdrop = element as HTMLElement;
    backdrop.style.setProperty('--display-hamper-safe-top', `${insets.top}px`);
    backdrop.style.setProperty('--display-hamper-safe-bottom', `${insets.bottom}px`);
  }, safeArea);

  const viewports = [
    { id: 'portrait-390x844', width: 390, height: 844 },
    { id: 'portrait-320x568', width: 320, height: 568 },
    { id: 'landscape-844x390', width: 844, height: 390 },
  ] as const;

  const measure = async () => page.evaluate(() => {
    const dialog = document.querySelector<HTMLElement>('.display-hamper__detail-dialog');
    const layout = dialog?.querySelector<HTMLElement>('.display-hamper__detail-layout--mobile');
    const basket = dialog?.querySelector<HTMLElement>('.display-hamper-basket');
    const sheet = dialog?.querySelector<HTMLElement>('.display-hamper__sheet');
    const content = dialog?.querySelector<HTMLElement>('.display-hamper__detail-content');
    const rail = dialog?.querySelector<HTMLElement>('.display-hamper__detail-basket-rail');
    const summary = basket?.querySelector<HTMLElement>('.display-hamper-basket__summary');
    const panel = basket?.querySelector<HTMLElement>('.display-hamper-basket__panel');
    const totalLabel = basket?.querySelector<HTMLElement>('.display-hamper-basket__summary-total small');
    const scrollContent = sheet?.querySelector<HTMLElement>('.display-hamper__detail-scroll-content');
    if (!dialog || !layout || !basket || !sheet || !content || !rail || !summary || !panel || !totalLabel || !scrollContent) throw new Error('Detail/Basket composition is incomplete.');
    const rect = (element: HTMLElement) => {
      const value = element.getBoundingClientRect();
      return { top: value.top, right: value.right, bottom: value.bottom, left: value.left, width: value.width, height: value.height };
    };
    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      documentWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
      dialog: rect(dialog),
      layoutDisplay: getComputedStyle(layout).display,
      layoutDirection: getComputedStyle(layout).flexDirection,
      rail: rect(rail),
      basket: rect(basket),
      railToBasketGap: rect(rail).bottom - rect(basket).bottom,
      basketTransform: getComputedStyle(basket).transform,
      summary: rect(summary),
      panel: rect(panel),
      totalLabel: rect(totalLabel),
      totalLabelWhiteSpace: getComputedStyle(totalLabel).whiteSpace,
      content: rect(content),
      contentComputed: {
        flex: getComputedStyle(content).flex,
        flexBasis: getComputedStyle(content).flexBasis,
        flexGrow: getComputedStyle(content).flexGrow,
        flexShrink: getComputedStyle(content).flexShrink,
        height: getComputedStyle(content).height,
        minHeight: getComputedStyle(content).minHeight,
        maxHeight: getComputedStyle(content).maxHeight,
        margin: getComputedStyle(content).margin,
        padding: getComputedStyle(content).padding,
        justifyContent: getComputedStyle(content).justifyContent,
        transitionProperty: getComputedStyle(content).transitionProperty,
        transitionDuration: getComputedStyle(content).transitionDuration,
        transitionDelay: getComputedStyle(content).transitionDelay,
      },
      layoutComputed: {
        flex: getComputedStyle(layout).flex,
        height: getComputedStyle(layout).height,
        minHeight: getComputedStyle(layout).minHeight,
        maxHeight: getComputedStyle(layout).maxHeight,
        gap: getComputedStyle(layout).gap,
      },
      railComputed: {
        flex: getComputedStyle(rail).flex,
        height: getComputedStyle(rail).height,
        minHeight: getComputedStyle(rail).minHeight,
        maxHeight: getComputedStyle(rail).maxHeight,
      },
      sheet: rect(sheet),
      contentToSheetGap: rect(sheet).top - rect(content).top,
      contentBottomToSheetBottom: rect(content).bottom - rect(sheet).bottom,
      scrollContent: rect(scrollContent),
      scrollContentScrollHeight: scrollContent.scrollHeight,
      scrollContentClientHeight: scrollContent.clientHeight,
      scrollContentOverflowY: getComputedStyle(scrollContent).overflowY,
      sheetOverflowY: getComputedStyle(sheet).overflowY,
      action: rect(dialog.querySelector<HTMLElement>('.display-hamper__detail-add')!),
      basketScrollWidth: basket.scrollWidth,
      basketClientWidth: basket.clientWidth,
      basketClientLeft: basket.clientLeft,
    };
  });

  const disclosure = detail.locator('.display-hamper__detail-disclosure');
  const resetDisclosureState = async () => {
    if (!(await disclosure.count())) return;
    await disclosure.evaluate((element) => {
      element.open = false;
      element.querySelectorAll<HTMLDetailsElement>('.display-hamper__source-price').forEach((nested) => {
        nested.open = false;
      });
    });
    await expect(disclosure).not.toHaveAttribute('open', '');
  };

  for (const viewport of viewports) {
    // Each viewport starts from the same compact state. The combined expanded
    // Basket + disclosure scenario must not leak into the next viewport.
    await resetDisclosureState();
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await expect(detail).toBeVisible();
    await expect(summary).toHaveAttribute('aria-expanded', 'false');
    const postResizeImmediate = await measure();
    await settleDetailComposition(page, detail);
    const collapsed = await measure();
    await testInfo.attach(viewport.id + '-responsive-settle-diagnostics.json', {
      body: Buffer.from(JSON.stringify({ immediate: postResizeImmediate, settled: collapsed }, null, 2)),
      contentType: 'application/json',
    });
    await page.screenshot({ path: testInfo.outputPath(viewport.id + '-basket-collapsed.png'), animations: 'disabled' });
    expect(collapsed.layoutDisplay, viewport.id + ' Mobile composition uses its explicit flex layout contract').toBe('flex');
    expect(collapsed.layoutDirection, viewport.id + ' Mobile composition places Basket above the bottom-anchored Detail sheet').toBe('column');
    expect(collapsed.dialog.top, viewport.id + ' Detail respects the system top inset').toBeGreaterThanOrEqual(safeArea.top - 1);
    expect(collapsed.dialog.bottom, viewport.id + ' Detail surface reaches the viewport bottom').toBeCloseTo(viewport.height, 0);
    expect(await page.locator('.display-hamper__sheet').evaluate((element) => getComputedStyle(element).paddingBottom), viewport.id + ' Sheet owns the bottom safe-area inset exactly once').toBe('36px');
    expect(collapsed.basketTransform, viewport.id + ' Basket rail entrance must not transform its layout box away from the Detail composition').toBe('none');
    expect(collapsed.basket.top, viewport.id + ' Basket remains inside the viewport').toBeGreaterThanOrEqual(-1);
    expect(collapsed.sheet.bottom, viewport.id + ' compact Detail sheet surface reaches the viewport edge').toBeCloseTo(viewport.height, 0);
    expect(collapsed.railToBasketGap, viewport.id + ' Basket rail must hug its visible Basket surface without reserving hidden space')
      .toBeLessThanOrEqual(1);
    expect(collapsed.railToBasketGap, viewport.id + ' Basket surface must remain inside its rail')
      .toBeGreaterThanOrEqual(-1);
    const compactSheetBasketGap = collapsed.sheet.top - collapsed.basket.bottom;
    expect(compactSheetBasketGap, viewport.id + ' Basket floats above Detail with a deliberate gap').toBeGreaterThanOrEqual(8);
    expect(compactSheetBasketGap, viewport.id + ' Detail sheet and Basket keep only the designed inter-surface gap').toBeLessThanOrEqual(16);
    expect(collapsed.basket.width, viewport.id + ' Basket fills its rail').toBeCloseTo(collapsed.rail.width, 0);
    // getBoundingClientRect() includes the Basket's 1px border on each side.
    // Compare the Summary against the actual content box, not the outer border box.
    expect(collapsed.summary.width, viewport.id + ' summary fills the dock content box').toBeCloseTo(collapsed.basketClientWidth, 0);
    expect(collapsed.summary.left, viewport.id + ' summary aligns with dock content left').toBeCloseTo(collapsed.basket.left + collapsed.basketClientLeft, 0);
    expect(collapsed.summary.right, viewport.id + ' summary aligns with dock content right').toBeCloseTo(collapsed.basket.right - collapsed.basketClientLeft, 0);
    expect(collapsed.basket.height, viewport.id + ' collapsed Basket has no reserved blank panel').toBeLessThanOrEqual(collapsed.summary.height + 8);
    expect(collapsed.rail.height, viewport.id + ' collapsed rail hugs its summary').toBeLessThanOrEqual(collapsed.summary.height + 8);
    expect(collapsed.rail.bottom, viewport.id + ' Basket rail remains separated from Detail sheet').toBeLessThanOrEqual(collapsed.sheet.top - 8);
    expect(collapsed.sheet.bottom, viewport.id + ' Detail sheet bottom').toBeLessThanOrEqual(viewport.height + 1);
    expect(collapsed.sheet.bottom - collapsed.action.bottom, viewport.id + ' collapsed Detail hugs its last action instead of reserving viewport-height whitespace').toBeLessThanOrEqual(72);
    expect(collapsed.documentWidth, viewport.id + ' document width').toBeLessThanOrEqual(viewport.width + 1);
    expect(collapsed.basketScrollWidth, viewport.id + ' Basket horizontal content').toBeLessThanOrEqual(collapsed.basketClientWidth + 1);
    expect(collapsed.totalLabelWhiteSpace, viewport.id + ' Basket total label stays on one line').toBe('nowrap');
    expect(collapsed.totalLabel.height, viewport.id + ' Basket total label does not wrap vertically').toBeLessThanOrEqual(18);

    // Basket interaction must remain inside the Detail context and consume its available space.
    await summary.click();
    await expect(summary).toHaveAttribute('aria-expanded', 'true');
    const openingPanelMotion = await detail.locator('.display-hamper-basket__panel').evaluate((panel) => {
      const animation = panel.getAnimations().find((item) => item.playState === 'running');
      const lastFrame = animation?.effect?.getKeyframes().at(-1);
      return {
        targetHeight: Number.parseFloat(String(lastFrame?.height ?? '0')),
        duration: Number(animation?.effect?.getTiming().duration ?? 0),
      };
    });
    expect(openingPanelMotion.targetHeight, viewport.id + ' Basket opening animation must have a non-zero target immediately').toBeGreaterThan(0);
    expect(openingPanelMotion.duration, viewport.id + ' Basket opening feedback starts without a delayed zero-height hold').toBeGreaterThan(0);
    await expect(detail).toBeVisible();
    await settleBasketMotion(page);
    const expanded = await measure();
    await page.screenshot({ path: testInfo.outputPath(viewport.id + '-basket-expanded.png'), animations: 'disabled' });
    expect(expanded.dialog.top, viewport.id + ' expanded Detail respects the system top inset').toBeGreaterThanOrEqual(safeArea.top - 1);
    expect(expanded.dialog.bottom, viewport.id + ' expanded Detail surface reaches the viewport bottom').toBeCloseTo(viewport.height, 0);
    expect(expanded.sheet.bottom, viewport.id + ' expanded Detail sheet surface reaches the viewport edge').toBeCloseTo(viewport.height, 0);
    expect(expanded.basket.height, viewport.id + ' expanded Basket consumes real vertical composition space').toBeGreaterThan(collapsed.basket.height + 24);
    expect(expanded.railToBasketGap, viewport.id + ' expanded Basket rail hugs its visible Basket surface')
      .toBeLessThanOrEqual(1);
    expect(expanded.railToBasketGap, viewport.id + ' expanded Basket surface remains inside its rail')
      .toBeGreaterThanOrEqual(-1);
    const expandedSheetBasketGap = expanded.sheet.top - expanded.basket.bottom;
    expect(expandedSheetBasketGap, viewport.id + ' expanded Basket floats above Detail with a deliberate gap').toBeGreaterThanOrEqual(8);
    expect(expandedSheetBasketGap, viewport.id + ' expanded Detail sheet and Basket keep only the designed inter-surface gap').toBeLessThanOrEqual(16);
    // The Detail only yields height when the combined intrinsic surfaces need
    // it. On a roomy portrait viewport, the floating Basket can expand without
    // moving the compact Detail at all; requiring a mandatory top shift is a
    // false positive. The gap and viewport assertions above remain authoritative.
    expect(expanded.sheet.top, viewport.id + ' expanded Basket must never push Detail upward or outside its slot')
      .toBeGreaterThanOrEqual(collapsed.sheet.top - 1);
    expect(expanded.sheet.height, viewport.id + ' expanded Basket may preserve or reduce Detail height, never enlarge it')
      .toBeLessThanOrEqual(collapsed.sheet.height + 1);
    expect(expanded.panel.top, viewport.id + ' Basket panel opens directly below the summary').toBeCloseTo(expanded.summary.bottom, 0);
    expect(expanded.panel.bottom, viewport.id + ' expanded Basket panel remains inside its rail').toBeLessThanOrEqual(expanded.basket.bottom + 1);
    const overlayState = await detail.evaluate((element) => {
      const layout = element.querySelector<HTMLElement>('.display-hamper__detail-layout--mobile')!;
      const rail = element.querySelector<HTMLElement>('.display-hamper__detail-basket-rail')!;
      const panel = element.querySelector<HTMLElement>('.display-hamper-basket__panel')!;
      return {
        layoutOverflow: getComputedStyle(layout).overflow,
        railOverflow: getComputedStyle(rail).overflow,
        panelHeight: panel.getBoundingClientRect().height,
        panelPointerEvents: getComputedStyle(panel).pointerEvents,
      };
    });
    expect(overlayState.layoutOverflow, viewport.id + ' coordinated Mobile composition clips only within its viewport allocation').toBe('hidden');
    expect(overlayState.railOverflow, viewport.id + ' Basket rail keeps its own overflow visible').toBe('visible');
    expect(overlayState.panelHeight, viewport.id + ' expanded Basket panel has measurable height').toBeGreaterThan(24);
    expect(overlayState.panelPointerEvents, viewport.id + ' expanded Basket panel remains interactive').toBe('auto');
    expect(expanded.sheet.bottom, viewport.id + ' Product Detail remains bottom-anchored when Basket is expanded').toBeCloseTo(viewport.height, 0);
    expect(expanded.sheet.bottom, viewport.id + ' expanded sheet bottom').toBeLessThanOrEqual(viewport.height + 1);
    expect(expanded.sheet.bottom - expanded.action.bottom, viewport.id + ' expanded Detail hugs its last action without a reserved blank panel').toBeLessThanOrEqual(72);
    expect(expanded.documentWidth, viewport.id + ' expanded document width').toBeLessThanOrEqual(viewport.width + 1);
    expect(expanded.basketScrollWidth, viewport.id + ' expanded Basket horizontal content').toBeLessThanOrEqual(expanded.basketClientWidth + 1);
    await expect(detail.getByRole('button', { name: 'Thêm vào Giỏ Hamper' })).toBeVisible();

    // On the compact 320x568 composition Chromium reports this visible Summary
    // outside Playwright's locator viewport after the nested Detail scroll settles.
    // Keep a genuine pointer interaction, guarded by live geometry and hit-testing.
    const collapseSummaryTarget = await summary.evaluate((element) => {
      const rect = element.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const hit = document.elementFromPoint(x, y);
      return {
        rect: { top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left, width: rect.width, height: rect.height },
        center: { x, y },
        viewport: { width: window.innerWidth, height: window.innerHeight },
        hitTargetIsSummary: Boolean(hit && (hit === element || element.contains(hit))),
      };
    });
    expect(collapseSummaryTarget.rect.top, viewport.id + ' Basket Summary remains inside the viewport before collapse').toBeGreaterThanOrEqual(0);
    expect(collapseSummaryTarget.rect.bottom, viewport.id + ' Basket Summary remains inside the viewport before collapse').toBeLessThanOrEqual(collapseSummaryTarget.viewport.height);
    expect(collapseSummaryTarget.center.x, viewport.id + ' Basket Summary center remains inside the viewport before collapse').toBeGreaterThanOrEqual(0);
    expect(collapseSummaryTarget.center.x, viewport.id + ' Basket Summary center remains inside the viewport before collapse').toBeLessThanOrEqual(collapseSummaryTarget.viewport.width);
    expect(collapseSummaryTarget.center.y, viewport.id + ' Basket Summary center remains inside the viewport before collapse').toBeGreaterThanOrEqual(0);
    expect(collapseSummaryTarget.center.y, viewport.id + ' Basket Summary center remains inside the viewport before collapse').toBeLessThanOrEqual(collapseSummaryTarget.viewport.height);
    expect(collapseSummaryTarget.hitTargetIsSummary, viewport.id + ' Basket Summary center resolves to its own hit target before collapse').toBe(true);
    await page.mouse.click(collapseSummaryTarget.center.x, collapseSummaryTarget.center.y);
    await expect(summary).toHaveAttribute('aria-expanded', 'false');
    await expect(detail).toBeVisible();
    await settleBasketMotion(page);

    // Combined Mobile state: expanding secondary product facts must not eject
    // the already-expanded Basket. Both surfaces retain their viewport slots.
    if (await disclosure.count()) {
      await disclosure.locator(':scope > summary').click();
      await expect(disclosure).toHaveAttribute('open', '');
      const disclosureMotion = await disclosure.evaluate((element) => {
        const content = element.querySelector<HTMLElement>('.display-hamper__detail-disclosure-content');
        if (!content) throw new Error('Disclosure content wrapper is missing.');
        const nativeSupported = CSS.supports('selector(details::details-content)');
        const nativeDuration = getComputedStyle(element, '::details-content').transitionDuration;
        const fallbackDuration = getComputedStyle(content).transitionDuration;
        return { nativeSupported, nativeDuration, fallbackDuration };
      });
      expect(Number.parseFloat(disclosureMotion.fallbackDuration), 'Mobile disclosure uses the cross-engine wrapper transition')
        .toBeGreaterThan(0);
      const sourcePrice = disclosure.locator('.display-hamper__source-price');
      if (await sourcePrice.count()) {
        await sourcePrice.locator(':scope > summary').click();
        await expect(sourcePrice).toHaveAttribute('open', '');
      }
      // At 320x568, the Summary remains visibly rendered but Playwright's
      // locator actionability reports it outside the viewport after the nested
      // Detail scroll region is moved. Verify the actual browser hit target
      // before sending a real pointer event at its on-screen center.
      const disclosureSummaryTarget = await summary.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        const hit = document.elementFromPoint(x, y);
        return {
          rect: { top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left, width: rect.width, height: rect.height },
          center: { x, y },
          viewport: { width: innerWidth, height: innerHeight },
          hitTargetIsSummary: Boolean(hit && (hit === element || element.contains(hit))),
        };
      });
      await testInfo.attach(viewport.id + '-disclosure-summary-hit-test.json', {
        body: Buffer.from(JSON.stringify(disclosureSummaryTarget, null, 2)),
        contentType: 'application/json',
      });
      expect(disclosureSummaryTarget.rect.top, viewport.id + ' Basket Summary remains inside the viewport').toBeGreaterThanOrEqual(0);
      expect(disclosureSummaryTarget.rect.bottom, viewport.id + ' Basket Summary remains inside the viewport').toBeLessThanOrEqual(disclosureSummaryTarget.viewport.height);
      expect(disclosureSummaryTarget.center.x, viewport.id + ' Basket Summary center remains inside the viewport').toBeGreaterThanOrEqual(0);
      expect(disclosureSummaryTarget.center.x, viewport.id + ' Basket Summary center remains inside the viewport').toBeLessThanOrEqual(disclosureSummaryTarget.viewport.width);
      expect(disclosureSummaryTarget.center.y, viewport.id + ' Basket Summary center remains inside the viewport').toBeGreaterThanOrEqual(0);
      expect(disclosureSummaryTarget.center.y, viewport.id + ' Basket Summary center remains inside the viewport').toBeLessThanOrEqual(disclosureSummaryTarget.viewport.height);
      expect(disclosureSummaryTarget.hitTargetIsSummary, viewport.id + ' Basket Summary center resolves to its own hit target').toBe(true);
      await page.mouse.click(disclosureSummaryTarget.center.x, disclosureSummaryTarget.center.y);
      await expect(summary).toHaveAttribute('aria-expanded', 'true');
      await settleBasketMotion(page);
      const denseState = await detail.evaluate((element) => {
        const layout = element.querySelector<HTMLElement>('.display-hamper__detail-layout--mobile')!;
        const content = element.querySelector<HTMLElement>('.display-hamper__detail-content')!;
        const rail = element.querySelector<HTMLElement>('.display-hamper__detail-basket-rail')!;
        const composition = element.querySelector<HTMLElement>('.display-hamper-basket__mobile-composition')!;
        const summaryRect = element.querySelector<HTMLElement>('.display-hamper-basket__summary')!.getBoundingClientRect();
        const panelRect = element.querySelector<HTMLElement>('.display-hamper-basket__panel')!.getBoundingClientRect();
        return {
          layoutOverflowY: getComputedStyle(layout).overflowY,
          layoutPaddingBottom: getComputedStyle(layout).paddingBottom,
          sheetPaddingBottom: getComputedStyle(element.querySelector<HTMLElement>('.display-hamper__sheet')!).paddingBottom,
          contentBottom: content.getBoundingClientRect().bottom,
          railTop: rail.getBoundingClientRect().top,
          railBottom: rail.getBoundingClientRect().bottom,
          compositionDirection: getComputedStyle(composition).flexDirection,
          summaryTop: summaryRect.top,
          summaryBottom: summaryRect.bottom,
          panelTop: panelRect.top,
          panelBottom: panelRect.bottom,
          basketTop: element.querySelector<HTMLElement>('.display-hamper-basket')!.getBoundingClientRect().top,
          basketBottom: element.querySelector<HTMLElement>('.display-hamper-basket')!.getBoundingClientRect().bottom,
          sheetTop: element.querySelector<HTMLElement>('.display-hamper__sheet')!.getBoundingClientRect().top,
          sheetBottom: element.querySelector<HTMLElement>('.display-hamper__sheet')!.getBoundingClientRect().bottom,
          actionTop: element.querySelector<HTMLElement>('.display-hamper__detail-add')!.getBoundingClientRect().top,
          actionBottom: element.querySelector<HTMLElement>('.display-hamper__detail-add')!.getBoundingClientRect().bottom,
          scrollTop: element.querySelector<HTMLElement>('.display-hamper__detail-scroll-content')!.scrollTop,
          scrollHeight: element.querySelector<HTMLElement>('.display-hamper__detail-scroll-content')!.scrollHeight,
          clientHeight: element.querySelector<HTMLElement>('.display-hamper__detail-scroll-content')!.clientHeight,
          scrollOverflowY: getComputedStyle(element.querySelector<HTMLElement>('.display-hamper__detail-scroll-content')!).overflowY,
          sheetOverflowY: getComputedStyle(element.querySelector<HTMLElement>('.display-hamper__sheet')!).overflowY,
          viewportHeight: window.innerHeight,
          layoutScrollHeight: layout.scrollHeight,
          layoutClientHeight: layout.clientHeight,
        };
      });
      await page.screenshot({ path: testInfo.outputPath(viewport.id + '-basket-and-disclosure-expanded.png'), animations: 'disabled' });
      expect(denseState.layoutOverflowY).toBe('hidden');
      expect(denseState.compositionDirection).toBe('column');
      expect(denseState.railBottom).toBeLessThanOrEqual(denseState.sheetTop + 1);
      expect(denseState.summaryTop).toBeGreaterThanOrEqual(denseState.basketTop - 1);
      expect(denseState.panelTop).toBeCloseTo(denseState.summaryBottom, 0);
      expect(denseState.panelBottom).toBeLessThanOrEqual(denseState.basketBottom + 1);
      expect(denseState.sheetBottom).toBeCloseTo(denseState.viewportHeight, 0);
      expect(denseState.basketBottom).toBeLessThanOrEqual(denseState.sheetTop - 8);
      expect(denseState.sheetTop).toBeGreaterThanOrEqual(safeArea.top - 1);
      expect(denseState.sheetOverflowY).toBe('hidden');
      expect(denseState.scrollOverflowY).toBe('auto');
      expect(denseState.scrollHeight).toBeGreaterThan(denseState.clientHeight + 24);
      expect(denseState.actionTop).toBeGreaterThanOrEqual(denseState.sheetTop);
      expect(denseState.actionBottom).toBeLessThanOrEqual(denseState.viewportHeight + 1);
      expect(denseState.layoutScrollHeight).toBeLessThanOrEqual(denseState.layoutClientHeight + 1);

      // Scroll the long product facts to their end. The action row and floating
      // Basket must remain stationary and fully visible while only Detail facts move.
      const pinnedBeforeScroll = await detail.evaluate((element) => ({
        action: element.querySelector<HTMLElement>('.display-hamper__detail-add')!.getBoundingClientRect().toJSON(),
        basket: element.querySelector<HTMLElement>('.display-hamper-basket')!.getBoundingClientRect().toJSON(),
      }));
      await detail.locator('.display-hamper__detail-scroll-content').evaluate((element) => {
        element.scrollTop = element.scrollHeight;
      });
      await expect.poll(() => detail.locator('.display-hamper__detail-scroll-content').evaluate((element) => element.scrollTop))
        .toBeGreaterThan(0);
      await page.screenshot({ path: testInfo.outputPath(viewport.id + '-basket-disclosure-scrolled-action-pinned.png'), animations: 'disabled' });
      const pinnedAfterScroll = await detail.evaluate((element) => ({
        action: element.querySelector<HTMLElement>('.display-hamper__detail-add')!.getBoundingClientRect().toJSON(),
        basket: element.querySelector<HTMLElement>('.display-hamper-basket')!.getBoundingClientRect().toJSON(),
      }));
      expect(pinnedAfterScroll.action.top).toBeCloseTo(pinnedBeforeScroll.action.top, 0);
      expect(pinnedAfterScroll.action.bottom).toBeCloseTo(pinnedBeforeScroll.action.bottom, 0);
      expect(pinnedAfterScroll.basket.top).toBeCloseTo(pinnedBeforeScroll.basket.top, 0);
      expect(pinnedAfterScroll.basket.bottom).toBeCloseTo(pinnedBeforeScroll.basket.bottom, 0);
      expect(pinnedAfterScroll.action.bottom).toBeLessThanOrEqual(denseState.viewportHeight + 1);

      // Capture the actual hit target and every clipping/scrolling ancestor at
      // the failing interaction boundary. This distinguishes layout clipping,
      // viewport-coordinate drift and an overlapping hit target without
      // bypassing Playwright's normal actionability checks.
      const summaryHitTest = await summary.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        const visual = window.visualViewport;
        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        const ancestors = [];
        let current: HTMLElement | null = element as HTMLElement;
        while (current) {
          const style = getComputedStyle(current);
          const box = current.getBoundingClientRect();
          ancestors.push({
            tag: current.tagName,
            className: typeof current.className === 'string' ? current.className : '',
            rect: { top: box.top, right: box.right, bottom: box.bottom, left: box.left, width: box.width, height: box.height },
            overflowX: style.overflowX,
            overflowY: style.overflowY,
            position: style.position,
            transform: style.transform,
            clipPath: style.clipPath,
            scrollTop: current.scrollTop,
            scrollHeight: current.scrollHeight,
            clientHeight: current.clientHeight,
          });
          current = current.parentElement;
        }
        const hit = document.elementFromPoint(x, y);
        return {
          viewport: { innerWidth: window.innerWidth, innerHeight: window.innerHeight, outerWidth: window.outerWidth, outerHeight: window.outerHeight, scrollX: window.scrollX, scrollY: window.scrollY },
          visualViewport: visual ? { width: visual.width, height: visual.height, offsetLeft: visual.offsetLeft, offsetTop: visual.offsetTop, pageLeft: visual.pageLeft, pageTop: visual.pageTop, scale: visual.scale } : null,
          summary: { rect: { top: rect.top, right: rect.right, bottom: rect.bottom, left: rect.left, width: rect.width, height: rect.height }, center: { x, y }, connected: element.isConnected },
          hitTarget: hit ? { tag: hit.tagName, className: typeof (hit as HTMLElement).className === 'string' ? (hit as HTMLElement).className : '', isSummary: hit === element || element.contains(hit) } : null,
          ancestors,
        };
      });
      await testInfo.attach(viewport.id + '-summary-hit-test.json', {
        body: Buffer.from(JSON.stringify(summaryHitTest, null, 2)),
        contentType: 'application/json',
      });
      // The Summary is a fixed, visible hit target inside a nested scroll root.
      // Playwright locator.click() can misclassify it as outside the viewport
      // after scrollIntoViewIfNeeded, even when Chromium hit-testing confirms
      // its center is visible and resolves to the Summary itself. Preserve a
      // real pointer interaction: validate the current viewport hit target,
      // then click that exact on-screen coordinate without force/bypass.
      expect(summaryHitTest.summary.rect.top, viewport.id + ' Basket Summary remains inside the viewport').toBeGreaterThanOrEqual(0);
      expect(summaryHitTest.summary.rect.bottom, viewport.id + ' Basket Summary remains inside the viewport').toBeLessThanOrEqual(summaryHitTest.viewport.innerHeight);
      expect(summaryHitTest.summary.center.x, viewport.id + ' Basket Summary center remains inside the viewport').toBeGreaterThanOrEqual(0);
      expect(summaryHitTest.summary.center.x, viewport.id + ' Basket Summary center remains inside the viewport').toBeLessThanOrEqual(summaryHitTest.viewport.innerWidth);
      expect(summaryHitTest.summary.center.y, viewport.id + ' Basket Summary center remains inside the viewport').toBeGreaterThanOrEqual(0);
      expect(summaryHitTest.summary.center.y, viewport.id + ' Basket Summary center remains inside the viewport').toBeLessThanOrEqual(summaryHitTest.viewport.innerHeight);
      expect(summaryHitTest.hitTarget?.isSummary, viewport.id + ' Basket Summary center resolves to its own hit target').toBe(true);
      await page.mouse.click(summaryHitTest.summary.center.x, summaryHitTest.summary.center.y);
      await expect(summary).toHaveAttribute('aria-expanded', 'false');
      await settleBasketMotion(page);
    }
  }

  const exitingDetail = page.locator('.display-hamper__detail-dialog');
  await detail.getByRole('button', { name: 'Đóng chi tiết' }).click();
  await expect(exitingDetail).toHaveAttribute('data-detail-closing', 'true');
  await expect.poll(() => exitingDetail.evaluate((dialog) => dialog.getAnimations().some((animation) => animation.playState === 'running'))).toBe(true);
  await expect.poll(() => exitingDetail.evaluate((dialog) => Number(getComputedStyle(dialog).opacity))).toBeLessThan(1);
  const mobileExitState = await exitingDetail.evaluate((dialog) => ({
    opacity: Number(getComputedStyle(dialog).opacity),
    runningChildAnimations: dialog.querySelector('.display-hamper__sheet')!.getAnimations({ subtree: true })
      .filter((animation) => animation.playState === 'running').length,
  }));
  expect(mobileExitState.opacity).toBeGreaterThan(0);
  expect(mobileExitState.runningChildAnimations, 'Mobile child motion is frozen while the Detail surface exits').toBe(0);
  await expect(exitingDetail).toHaveCount(0);
  const dock = page.locator('.display-hamper-basket[data-basket-platform="mobile"]');
  await expect(dock).toBeVisible();
  expect(await dock.evaluate((node, original) => node === original, originalBasketNode),
    'Mobile Basket DOM identity is preserved when returning to Dock');
  // The dock re-enters after Detail closes. Measure its settled layout, not an in-flight reveal transform.
  await settleBasketMotion(page);
  await expect(dock.locator('.display-hamper-basket__summary')).toHaveAttribute('aria-expanded', 'false');
  await expect(dock, 'Returning to Dock clears the Detail presentation state').not.toHaveClass(/is-detail-context/);
  await expect.poll(() => dock.evaluate((element) => (element as HTMLElement).style.getPropertyValue('box-shadow')), {
    message: 'Detail exit does not persist an inline shadow on the independently-owned Basket',
  }).toBe('');
  await expect.poll(() => dock.evaluate((element) => getComputedStyle(element).boxShadow), {
    message: 'Dock surface returns to its flat shadow-free presentation',
  }).toBe('none');
  const dockGeometry = await dock.evaluate((element) => {
    const root = element.getBoundingClientRect();
    const summary = element.querySelector('.display-hamper-basket__summary')!.getBoundingClientRect();
    const basket = element as HTMLElement;
    return {
      contentWidth: basket.clientWidth,
      contentLeft: root.left + basket.clientLeft,
      summaryWidth: summary.width,
      summaryLeft: summary.left,
      summaryRight: summary.right,
      contentRight: root.right - basket.clientLeft,
    };
  });
  expect(dockGeometry.summaryWidth, 'Mobile dock Summary fills the inner content width').toBeCloseTo(dockGeometry.contentWidth, 0);
  expect(dockGeometry.summaryLeft, 'Mobile dock Summary starts at the inner content edge').toBeCloseTo(dockGeometry.contentLeft, 0);
  expect(dockGeometry.summaryRight, 'Mobile dock Summary reaches the inner content edge').toBeCloseTo(dockGeometry.contentRight, 0);
  const viewportGeometry = await page.evaluate(() => {
    const dock = document.querySelector<HTMLElement>('.display-hamper-basket[data-basket-platform="mobile"]')!;
    const workspace = document.querySelector<HTMLElement>('.display-hamper')!;
    const results = document.querySelector<HTMLElement>('.display-hamper__results')!;
    const rect = dock.getBoundingClientRect();
    return {
      left: rect.left,
      right: rect.right,
      bottom: rect.bottom,
      viewportWidth: document.documentElement.clientWidth,
      viewportHeight: document.documentElement.clientHeight,
      shadow: getComputedStyle(dock).boxShadow,
      workspacePaddingBottom: parseFloat(getComputedStyle(workspace).paddingBottom),
      resultsOverflowY: getComputedStyle(results).overflowY,
    };
  });
  expect(viewportGeometry.left, 'Collapsed dock is edge-to-edge').toBeCloseTo(0, 0);
  expect(viewportGeometry.right, 'Collapsed dock reaches viewport right edge').toBeCloseTo(viewportGeometry.viewportWidth, 0);
  expect(viewportGeometry.bottom, 'Collapsed dock is flush with the layout viewport bottom').toBeCloseTo(viewportGeometry.viewportHeight, 0);
  expect(viewportGeometry.shadow, 'Collapsed dock is a flat navigation rail').toBe('none');
  expect(viewportGeometry.workspacePaddingBottom, 'Workspace scroll area reserves the dock footprint').toBeGreaterThanOrEqual(76);
  expect(viewportGeometry.resultsOverflowY, 'Mobile results remain in the continuous workspace scroll').toBe('visible');

  await page.locator('.display-hamper').evaluate((element) => {
    const workspace = element as HTMLElement;
    workspace.scrollTop = workspace.scrollHeight;
  });
  await page.waitForTimeout(80);
  const finalResultGeometry = await page.evaluate(() => {
    const workspace = document.querySelector<HTMLElement>('.display-hamper')!;
    const dock = document.querySelector<HTMLElement>('.display-hamper-basket[data-basket-platform="mobile"]:not(.is-detail-context)')!;
    const lastResult = document.querySelector<HTMLElement>('.display-hamper__result:last-child')!;
    return {
      lastResultBottom: lastResult.getBoundingClientRect().bottom,
      dockTop: dock.getBoundingClientRect().top,
      scrollable: workspace.scrollHeight > workspace.clientHeight,
      measuredDockHeight: parseFloat(getComputedStyle(workspace).getPropertyValue('--display-hamper-mobile-dock-height')) || 0,
      actualDockHeight: dock.getBoundingClientRect().height,
    };
  });
  expect(await page.locator('.display-hamper__result').count(), 'Mobile renders the complete 36-product search result set').toBe(36);
  expect(finalResultGeometry.scrollable, 'Long Mobile search remains scrollable in the workspace').toBe(true);
  expect(finalResultGeometry.measuredDockHeight).toBeGreaterThanOrEqual(finalResultGeometry.actualDockHeight - 1);
  expect(finalResultGeometry.lastResultBottom, 'Last Mobile result can be brought fully above the fixed Basket dock').toBeLessThanOrEqual(finalResultGeometry.dockTop - 8);
});



test('Hamper Detail exits through Escape and backdrop without remounting Basket on Mobile and Desktop', async ({ page }, testInfo) => {
  test.setTimeout(180_000);
  const evidence: Array<Record<string, unknown>> = [];

  for (const platform of ['desktop', 'mobile'] as const) {
    for (const trigger of ['escape', 'backdrop'] as const) {
      const viewport = platform === 'desktop' ? { width: 1440, height: 900 } : { width: 390, height: 844 };
      await emulatePlatform(page, platform, viewport.width, viewport.height);
      await seedAuthenticatedSession(page);
      await page.setViewportSize(viewport);
      await page.goto('./', { waitUntil: 'domcontentloaded' });
      await expect(page.locator('.home-main')).toBeVisible();

      const fixture = await seedHamperFixture(page, 36);
      await page.locator('.seasonal-launcher--tet').click();
      await expect(page.locator('.seasonal-page--tet')).toBeVisible();
      await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
      await page.locator('.hamper-capability--display').click();
      await expect(page.locator('.display-hamper')).toBeVisible();

      const search = page.getByRole('textbox', { name: 'Tìm sản phẩm' });
      await search.fill('HMP PHASE 2B PRODUCT');
      const first = page.locator('.display-hamper__result[data-display-result-id="gold:00012345"]');
      await expect(first).toBeVisible();
      await settleSearchResultInteraction(page, first, first);
      let detail = page.getByRole('dialog', { name: fixture.productName });
      await expect(detail).toBeVisible();
      await detail.getByRole('button', { name: 'Thêm vào Giỏ Hamper' }).click();
      await expect(detail).toHaveCount(0);

      await search.fill('HMP PHASE 2B SECOND PRODUCT');
      const second = page.locator('.display-hamper__result').filter({ hasText: 'HMP PHASE 2B SECOND PRODUCT' });
      await expect(second).toBeVisible();
      await settleSearchResultInteraction(page, second, second);
      detail = page.getByRole('dialog', { name: 'HMP PHASE 2B SECOND PRODUCT' });
      await expect(detail).toBeVisible();
      await settleDialogMotion(page, detail);

      const basket = page.locator('.display-hamper-basket');
      await expect(basket).toBeVisible();
      const basketIdentity = await basket.evaluateHandle((node) => node);

      // Exercise the most demanding composition: expanded Basket plus expanded
      // product disclosure, not merely the compact Detail state.
      await basket.locator('.display-hamper-basket__summary').click();
      await settleBasketMotion(page);
      await expect(basket.locator('.display-hamper-basket__panel')).toBeVisible();
      const disclosure = detail.locator('.display-hamper__detail-disclosure');
      await expect(disclosure).toBeVisible();
      await disclosure.locator(':scope > summary').click();
      await expect(disclosure).toHaveAttribute('open', '');
      await settleDisclosureLayout(disclosure);
      await expect(detail.getByRole('button', { name: 'Thêm vào Giỏ Hamper' })).toBeVisible();

      const before = await detail.evaluate((dialog) => {
        const rect = dialog.getBoundingClientRect();
        const sheet = dialog.querySelector<HTMLElement>('.display-hamper__sheet')!.getBoundingClientRect();
        const basketNode = dialog.querySelector<HTMLElement>('.display-hamper-basket')!;
        const panel = basketNode.querySelector<HTMLElement>('.display-hamper-basket__panel')!;
        const disclosureNode = dialog.querySelector<HTMLElement>('.display-hamper__detail-disclosure')!;
        const disclosureContent = disclosureNode.getBoundingClientRect();
        const basketRect = basketNode.getBoundingClientRect();
        const panelRect = panel.getBoundingClientRect();
        return {
          dialog: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
          sheet: { x: sheet.x, y: sheet.y, width: sheet.width, height: sheet.height },
          basket: { x: basketRect.x, y: basketRect.y, width: basketRect.width, height: basketRect.height },
          basketPanel: { x: panelRect.x, y: panelRect.y, width: panelRect.width, height: panelRect.height, scrollHeight: panel.scrollHeight, clientHeight: panel.clientHeight },
          disclosure: { x: disclosureContent.x, y: disclosureContent.y, width: disclosureContent.width, height: disclosureContent.height, open: disclosureNode.hasAttribute('open') },
          hasBasket: dialog.getAttribute('data-detail-has-basket'),
          viewport: { width: innerWidth, height: innerHeight },
          horizontalOverflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) > innerWidth,
        };
      });
      expect(before.disclosure.open, `${platform}: expanded disclosure is part of exit evidence`).toBe(true);
      expect(before.basketPanel.height, `${platform}: expanded Basket panel has measurable height`).toBeGreaterThan(0);
      expect(before.horizontalOverflow, `${platform}: expanded Detail composition has no horizontal overflow`).toBe(false);

      const evidenceName = `hamper-detail-exit-${platform}-${trigger}`;
      const screenshotPath = testInfo.outputPath(`${evidenceName}.png`);
      await page.screenshot({ path: screenshotPath, fullPage: false });
      await writeFile(testInfo.outputPath(`${evidenceName}.json`), JSON.stringify({
        platform, trigger, viewport, fixture: fixture.releaseId, before,
      }, null, 2));
      evidence.push({ platform, trigger, viewport, before, screenshot: screenshotPath });

      const exitingDetail = page.locator('.display-hamper__detail-dialog');
      if (trigger === 'escape') {
        await page.keyboard.press('Escape');
      } else {
        await page.locator('.display-hamper__detail-backdrop').evaluate((element) => {
          element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
        });
      }

      await expect(exitingDetail).toHaveAttribute('data-detail-closing', 'true');
      await expect.poll(() => exitingDetail.evaluate((dialog) => dialog.getAnimations().some((animation) => animation.playState === 'running'))).toBe(true);
      // Capture a real intermediate animation frame. Do not disable animations
      // for this screenshot: Playwright would fast-forward them and hide defects.
      await page.waitForTimeout(55);
      const exitFramePath = testInfo.outputPath(`${evidenceName}-exit-frame.png`);
      const exitState = await exitingDetail.evaluate((dialog) => {
        const rect = dialog.getBoundingClientRect();
        const basketNode = dialog.querySelector<HTMLElement>('.display-hamper-basket')!;
        const basketRect = basketNode.getBoundingClientRect();
        const sheet = dialog.querySelector<HTMLElement>('.display-hamper__sheet')!;
        const sheetRect = sheet.getBoundingClientRect();
        return {
          opacity: Number(getComputedStyle(dialog).opacity),
          transform: getComputedStyle(dialog).transform,
          basketCount: dialog.querySelectorAll('.display-hamper-basket').length,
          basketRect: { x: basketRect.x, y: basketRect.y, width: basketRect.width, height: basketRect.height },
          sheetRect: { x: sheetRect.x, y: sheetRect.y, width: sheetRect.width, height: sheetRect.height },
          runningSurfaceAnimations: dialog.getAnimations().filter((animation) => animation.playState === 'running').length,
          runningChildAnimations: sheet.getAnimations({ subtree: true })
            .filter((animation) => animation.playState === 'running').length,
          dialogRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        };
      });
      await page.screenshot({ path: exitFramePath, fullPage: false });
      expect(exitState.opacity, `${platform}/${trigger}: intermediate Detail frame remains visible during exit`).toBeGreaterThan(0);
      expect(exitState.opacity, `${platform}/${trigger}: intermediate Detail frame is not a frozen fully opaque surface`).toBeLessThan(1);
      expect(exitState.runningSurfaceAnimations, `${platform}/${trigger}: exactly the surface exit remains active`).toBeGreaterThan(0);
      expect(exitState.basketCount, `${platform}/${trigger}: Basket remains in the Detail composition during exit`).toBe(1);
      expect(exitState.runningChildAnimations, `${platform}/${trigger}: child motion is frozen while the surface exits`).toBe(0);
      await writeFile(testInfo.outputPath(`${evidenceName}-exit-frame.json`), JSON.stringify(exitState, null, 2));
      evidence.push({ platform, trigger, exitState, exitFrame: exitFramePath });
      await expect(exitingDetail).toHaveCount(0);
      await expect(page.locator('.display-hamper-basket')).toBeVisible();
      expect(await basketIdentity.evaluate((node) => node.isConnected), `${platform}/${trigger}: Basket DOM identity survives Detail exit`).toBe(true);
      await settleBasketMotion(page);
      await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      const dockState = await basket.evaluate((node) => {
        const rect = node.getBoundingClientRect();
        const summary = node.querySelector<HTMLElement>('.display-hamper-basket__summary');
        if (!summary) throw new Error('Basket summary is missing after Detail exit.');
        const summaryRect = summary.getBoundingClientRect();
        const centerX = summaryRect.left + summaryRect.width / 2;
        const centerY = summaryRect.top + summaryRect.height / 2;
        const hit = document.elementFromPoint(centerX, centerY);
        return {
          basket: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height },
          summary: { left: summaryRect.left, top: summaryRect.top, right: summaryRect.right, bottom: summaryRect.bottom, width: summaryRect.width, height: summaryRect.height },
          viewport: { width: innerWidth, height: innerHeight },
          summaryHitTarget: Boolean(hit && (hit === summary || summary.contains(hit))),
          expanded: node.classList.contains('is-expanded'),
          horizontalOverflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) > innerWidth,
        };
      });
      expect(dockState.basket.width, `${platform}/${trigger}: restored Basket has measurable width`).toBeGreaterThan(0);
      expect(dockState.basket.height, `${platform}/${trigger}: restored Basket has measurable height`).toBeGreaterThan(0);
      expect(dockState.basket.left, `${platform}/${trigger}: restored Basket stays inside the left viewport edge`).toBeGreaterThanOrEqual(-1);
      expect(dockState.basket.right, `${platform}/${trigger}: restored Basket stays inside the right viewport edge`).toBeLessThanOrEqual(dockState.viewport.width + 1);
      expect(dockState.summary.top, `${platform}/${trigger}: Basket summary stays inside the top viewport edge`).toBeGreaterThanOrEqual(-1);
      expect(dockState.summary.bottom, `${platform}/${trigger}: Basket summary stays inside the bottom viewport edge`).toBeLessThanOrEqual(dockState.viewport.height + 1);
      expect(dockState.summaryHitTarget, `${platform}/${trigger}: no overlay intercepts the Basket summary hit target`).toBe(true);
      expect(dockState.horizontalOverflow, `${platform}/${trigger}: restored Dock has no horizontal overflow`).toBe(false);
      await writeFile(testInfo.outputPath(`${evidenceName}-dock-after-exit.json`), JSON.stringify(dockState, null, 2));
      evidence.push({ platform, trigger, dockState });
      const restoredSummary = basket.locator('.display-hamper-basket__summary');
      // Detail was opened from an expanded Basket. The Workspace must restore
      // that exact state when returning to Dock; do not click-toggle it open
      // before asserting the restored state, or the test reverses its own setup.
      await expect(basket).toHaveClass(/is-expanded/);
      await expect(restoredSummary).toHaveAttribute('aria-expanded', 'true');
      await expect(basket.locator('.display-hamper-basket__panel')).toBeVisible();
      await restoredSummary.click();
      await expect(basket).not.toHaveClass(/is-expanded/);
      await expect(restoredSummary).toHaveAttribute('aria-expanded', 'false');
      await restoredSummary.click();
      await expect(basket).toHaveClass(/is-expanded/);
      await expect(restoredSummary).toHaveAttribute('aria-expanded', 'true');
    }
  }

  await writeFile(testInfo.outputPath('hamper-detail-exit-evidence.json'), JSON.stringify(evidence, null, 2));
});

test('Hamper Desktop Product Detail keeps one sheet width with and without a Basket', async ({ page }) => {
  test.setTimeout(90_000);
  await emulatePlatform(page, 'desktop', 1440, 900);
  await seedAuthenticatedSession(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();

  const fixture = await seedHamperFixture(page, 36);
  // Start from a genuinely empty workspace so the first Detail has no Basket rail.
  await page.evaluate(async (userId) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    await display.clearDisplayActiveWorkingState(userId);
  }, fixture.userId);

  await page.locator('.seasonal-launcher--tet').click();
  await expect(page.locator('.seasonal-page--tet')).toBeVisible();
  await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
  await page.locator('.hamper-capability--display').click();
  await expect(page.locator('.display-hamper')).toBeVisible();
  const search = page.getByRole('textbox', { name: 'Tìm sản phẩm' });
  await search.fill('HMP PHASE 2B PRODUCT');
  const first = page.locator('.display-hamper__result[data-display-result-id="gold:00012345"]');
  await expect(first).toBeVisible();
  const priceComparison = first.locator('[data-price-reference]');
  await expect(priceComparison, 'Discounted result exposes one paired regular-price comparison').toBeVisible();
  const comparisonGeometry = await priceComparison.evaluate((element) => ({
    width: element.getBoundingClientRect().width,
    height: element.getBoundingClientRect().height,
    availableWidth: element.parentElement!.getBoundingClientRect().width,
    display: getComputedStyle(element).display,
    whiteSpace: getComputedStyle(element).whiteSpace,
  }));
  expect(comparisonGeometry.width, 'Price comparison remains inside the commercial price line').toBeLessThanOrEqual(comparisonGeometry.availableWidth + 1);
  expect(comparisonGeometry.height, 'Regular price and discount rate stay on one compact visual line').toBeLessThanOrEqual(26);
  // CSS Display blockifies inline-flex when this comparison is a flex item.
  expect(comparisonGeometry.display).toBe('flex');
  expect(comparisonGeometry.whiteSpace).toBe('nowrap');

  const desktopSearchGeometry = await page.evaluate(() => {
    const workspace = document.querySelector<HTMLElement>('.display-hamper')!;
    const results = document.querySelector<HTMLElement>('.display-hamper__results')!;
    return {
      workspaceOverflowY: getComputedStyle(workspace).overflowY,
      resultsOverflowY: getComputedStyle(results).overflowY,
      resultsMaxHeight: getComputedStyle(results).maxHeight,
      documentHeight: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
      viewportHeight: document.documentElement.clientHeight,
    };
  });
  expect(desktopSearchGeometry.workspaceOverflowY, 'Desktop workspace frame does not become a long page').toBe('hidden');
  expect(desktopSearchGeometry.resultsOverflowY, 'Desktop result collection owns vertical scrolling').toBe('auto');
  expect(desktopSearchGeometry.resultsMaxHeight, 'Desktop result collection uses the available flex height').toBe('none');
  expect(desktopSearchGeometry.documentHeight, 'Desktop search does not extend the document beyond the viewport').toBeLessThanOrEqual(desktopSearchGeometry.viewportHeight + 1);
  const desktopResultCount = await page.locator('.display-hamper__result').count();
  expect(desktopResultCount, 'Desktop renders the complete 36-product search result set').toBe(36);
  const desktopScrollGeometry = await page.locator('.display-hamper__results').evaluate((element) => {
    const results = element as HTMLElement;
    results.scrollTop = results.scrollHeight;
    const last = results.querySelector<HTMLElement>('.display-hamper__result:last-child')!;
    return {
      scrollHeight: results.scrollHeight,
      clientHeight: results.clientHeight,
      lastResultBottom: last.getBoundingClientRect().bottom,
      resultsBottom: results.getBoundingClientRect().bottom,
    };
  });
  expect(desktopScrollGeometry.scrollHeight, 'Long Desktop result set exceeds the available scroll viewport').toBeGreaterThan(desktopScrollGeometry.clientHeight);
  expect(desktopScrollGeometry.lastResultBottom, 'Desktop can scroll the final search result fully into the results viewport').toBeLessThanOrEqual(desktopScrollGeometry.resultsBottom + 1);

  await settleSearchResultInteraction(page, first, first);

  let detail = page.getByRole('dialog', { name: fixture.productName });
  await expect(detail).toBeVisible();
  await settleDialogMotion(page, detail);
  const desktopCommercialAlignment = await detail.evaluate((dialog) => {
    const priceLabel = dialog.querySelector<HTMLElement>('.display-hamper__detail-price-value > span')!.getBoundingClientRect();
    const stock = dialog.querySelector<HTMLElement>('.display-hamper__detail-stock')!;
    const stockLabel = stock.querySelector<HTMLElement>(':scope > span:first-child')!.getBoundingClientRect();
    const state = stock.querySelector<HTMLElement>('.display-hamper__detail-stock-value')!;
    const stateLabel = state.querySelector<HTMLElement>('strong')!.getBoundingClientRect();
    const quantity = state.querySelector<HTMLElement>('.display-hamper__stock-quantity-tag')!.getBoundingClientRect();
    return {
      columnLabelDelta: Math.abs(priceLabel.top - stockLabel.top),
      stateLineCenterDelta: Math.abs((stateLabel.top + stateLabel.height / 2) - (quantity.top + quantity.height / 2)),
      stateLineHeight: state.getBoundingClientRect().height,
      stockColumnAlign: getComputedStyle(dialog.querySelector('.display-hamper__detail-price')!).alignItems,
    };
  });
  expect(desktopCommercialAlignment.columnLabelDelta, 'Desktop price and stock labels share the same top alignment').toBeLessThanOrEqual(2);
  expect(desktopCommercialAlignment.stateLineCenterDelta, 'Desktop stock state and quantity share a vertical centerline').toBeLessThanOrEqual(2);
  expect(desktopCommercialAlignment.stateLineHeight, 'Desktop stock state remains a compact single line').toBeLessThanOrEqual(32);
  expect(desktopCommercialAlignment.stockColumnAlign).toBe('start');
  const disclosure = detail.locator('.display-hamper__detail-disclosure');
  await expect(disclosure).toBeVisible();
  await expect(disclosure).not.toHaveAttribute('open', '');
  await disclosure.locator(':scope > summary').click();
  await expect(disclosure).toHaveAttribute('open', '');
  await expect(detail.getByRole('button', { name: 'Thêm vào Giỏ Hamper' })).toBeVisible();
  await disclosure.locator(':scope > summary').click();
  await expect(disclosure).not.toHaveAttribute('open', '');
  const emptyBasketGeometry = await detail.evaluate((element) => {
    const dialog = element.getBoundingClientRect();
    const sheet = element.querySelector('.display-hamper__sheet')!.getBoundingClientRect();
    return { dialogWidth: dialog.width, sheetWidth: sheet.width, hasBasket: element.getAttribute('data-detail-has-basket') };
  });
  expect(emptyBasketGeometry.hasBasket).toBe('false');
  expect(emptyBasketGeometry.dialogWidth).toBeGreaterThanOrEqual(520);
  expect(emptyBasketGeometry.sheetWidth).toBeGreaterThanOrEqual(520);
  await detail.getByRole('button', { name: 'Thêm vào Giỏ Hamper' }).click();
  await expect(detail).toHaveCount(0);
  const basket = page.locator('.display-hamper-basket');
  await expect(basket).toBeVisible();
  // Detail close and the persistent portal host move are separate React
  // commit effects. Do not measure the Detail Rail's compact summary while
  // the same Basket instance is still transitioning back to Search.
  await expect(basket).not.toHaveClass(/is-detail-context/);
  await expect(basket).toHaveAttribute('data-basket-platform', 'desktop');
  await expect.poll(() => basket.evaluate((element) =>
    element.closest('.display-hamper__basket-portal-host')?.parentElement?.classList.contains('display-hamper__basket-portal-outlet') ?? false
  )).toBe(true);

  // Search's default Basket state is a quiet summary integrated into the
  // workspace, not an empty full-height panel. This must hold even with lines.
  const collapsedDockGeometry = await basket.evaluate((element) => {
    const root = element as HTMLElement;
    const summary = root.querySelector<HTMLElement>('.display-hamper-basket__summary')!;
    const panel = root.querySelector<HTMLElement>('.display-hamper-basket__panel')!;
    const rootRect = root.getBoundingClientRect();
    const summaryRect = summary.getBoundingClientRect();
    const style = getComputedStyle(root);
    return {
      expanded: summary.getAttribute('aria-expanded'),
      rootHeight: rootRect.height,
      summaryHeight: summaryRect.height,
      panelHeight: panel.getBoundingClientRect().height,
      background: style.backgroundColor,
      boxShadow: style.boxShadow,
      borderRadius: style.borderRadius,
    };
  });
  expect(collapsedDockGeometry.expanded).toBe('false');
  expect(collapsedDockGeometry.rootHeight).toBeLessThanOrEqual(collapsedDockGeometry.summaryHeight + 2);
  expect(collapsedDockGeometry.panelHeight).toBeLessThanOrEqual(1);
  expect(collapsedDockGeometry.background).toBe('rgba(0, 0, 0, 0)');
  expect(collapsedDockGeometry.boxShadow).toBe('none');
  expect(collapsedDockGeometry.borderRadius).toBe('0px');

  // Populate enough unique lines to prove the Desktop Basket has a real,
  // independently scrollable line region rather than a clipped full panel.
  await search.fill('HMP PHASE 2B PRODUCT');
  for (let index = 0; index < 8; index += 1) {
    const nextQuickAdd = page.locator('.display-search-result__add:not(:disabled)').first();
    await expect(nextQuickAdd, 'A distinct eligible product remains available for Quick Add').toBeVisible();
    await nextQuickAdd.click();
    await expect(basket.locator('.display-hamper-basket__line')).toHaveCount(index + 2);
  }
  await expect(basket.locator('.display-hamper-basket__line')).toHaveCount(9);
  await expect(basket.locator('.display-hamper-basket__summary')).toHaveAttribute('aria-expanded', 'false');
  const stillCollapsedHeight = await basket.evaluate((element) => element.getBoundingClientRect().height);
  const compactSummaryHeight = await basket.locator('.display-hamper-basket__summary').evaluate((element) => element.getBoundingClientRect().height);
  expect(stillCollapsedHeight).toBeLessThanOrEqual(compactSummaryHeight + 2);
  await basket.locator('.display-hamper-basket__summary').click();
  await settleBasketMotion(page);

  const dockBasketGeometry = await basket.evaluate((element) => {
    const root = element as HTMLElement;
    const body = document.querySelector<HTMLElement>('.display-hamper__body')!;
    const lines = root.querySelector<HTMLElement>('.display-hamper-basket__lines')!;
    const footer = root.querySelector<HTMLElement>('.display-hamper-basket__footer')!;
    const rootRect = root.getBoundingClientRect();
    const bodyRect = body.getBoundingClientRect();
    const linesRect = lines.getBoundingClientRect();
    const footerRect = footer.getBoundingClientRect();
    return {
      rootBottom: rootRect.bottom,
      bodyBottom: bodyRect.bottom,
      linesClientHeight: lines.clientHeight,
      linesScrollHeight: lines.scrollHeight,
      linesOverflowY: getComputedStyle(lines).overflowY,
      panelDisplay: getComputedStyle(root.querySelector('.display-hamper-basket__panel')!).display,
      footerBottom: footerRect.bottom,
      footerTop: footerRect.top,
      linesBottom: linesRect.bottom,
      footerVisible: footerRect.height > 0 && footerRect.top >= rootRect.top && footerRect.bottom <= rootRect.bottom,
      background: getComputedStyle(root).backgroundColor,
      boxShadow: getComputedStyle(root).boxShadow,
      borderRadius: getComputedStyle(root).borderRadius,
    };
  });
  expect(dockBasketGeometry.rootBottom).toBeLessThanOrEqual(dockBasketGeometry.bodyBottom + 1);
  expect(dockBasketGeometry.background).toBe('rgb(255, 250, 244)');
  expect(dockBasketGeometry.boxShadow).not.toBe('none');
  expect(dockBasketGeometry.borderRadius).toBe('18px');
  expect(dockBasketGeometry.panelDisplay).toBe('flex');
  expect(dockBasketGeometry.linesOverflowY).toBe('auto');
  expect(dockBasketGeometry.linesScrollHeight).toBeGreaterThan(dockBasketGeometry.linesClientHeight);
  expect(dockBasketGeometry.footerVisible, 'Dock review action stays inside the expanded Basket surface').toBe(true);
  expect(dockBasketGeometry.footerTop).toBeGreaterThanOrEqual(dockBasketGeometry.linesBottom - 1);

  const dockScrollBefore = await basket.locator('.display-hamper-basket__lines').evaluate((element) => element.scrollTop);
  const dockLinesBox = await basket.locator('.display-hamper-basket__lines').boundingBox();
  if (!dockLinesBox) throw new Error('Desktop Basket line scroll region has no hit target.');
  await page.mouse.move(dockLinesBox.x + dockLinesBox.width / 2, dockLinesBox.y + dockLinesBox.height / 2);
  await page.mouse.wheel(0, 520);
  await expect.poll(() => basket.locator('.display-hamper-basket__lines').evaluate((element) => element.scrollTop))
    .toBeGreaterThan(dockScrollBefore);

  // Reach the final line through normal wheel input, then prove its content and
  // every line-level management control remain usable at the bottom of the list.
  await page.mouse.wheel(0, 1800);
  const basketLines = basket.locator('.display-hamper-basket__lines');
  const lastLineFullyVisible = () => basketLines.evaluate((element) => {
    const last = element.lastElementChild as HTMLElement | null;
    if (!last) return false;
    const viewport = element.getBoundingClientRect();
    const line = last.getBoundingClientRect();
    return line.bottom <= viewport.bottom + 1 && line.top >= viewport.top - 1;
  });
  // Chromium may coalesce a large wheel delta while the scroll container is
  // settling after the first input. Keep using real wheel input until the last
  // line is fully reachable; never set scrollTop directly in this interaction test.
  for (let attempt = 0; attempt < 12 && !(await lastLineFullyVisible()); attempt += 1) {
    const hitArea = await basketLines.boundingBox();
    if (!hitArea) throw new Error('Desktop Basket line viewport disappeared during scroll.');
    await page.mouse.move(hitArea.x + hitArea.width / 2, hitArea.y + hitArea.height / 2);
    await page.mouse.wheel(0, 900);
    await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
  }
  await expect.poll(lastLineFullyVisible).toBe(true);
  const lastLine = basket.locator('.display-hamper-basket__line').last();
  await expect(lastLine).toContainText('HMP PHASE 2B PRODUCT');
  const increaseLast = lastLine.getByRole('button', { name: /Tăng số lượng/ });
  const decreaseLast = lastLine.getByRole('button', { name: /Giảm số lượng/ });
  const quantityLast = lastLine.locator('[data-display-line-quantity]');
  await expect(increaseLast).toBeVisible();
  await expect(decreaseLast).toBeVisible();
  await expect(lastLine.getByRole('button', { name: /Bỏ .* khỏi Giỏ Hamper/ })).toBeVisible();
  await expect(quantityLast).toHaveText('1');
  await increaseLast.click();
  await expect(quantityLast).toHaveText('2');
  await decreaseLast.click();
  await expect(quantityLast).toHaveText('1');

  // Removal is also a real action on the final, scrolled-to line.
  await lastLine.getByRole('button', { name: /Bỏ .* khỏi Giỏ Hamper/ }).click();
  await expect(basket.locator('.display-hamper-basket__line')).toHaveCount(8);
  await expect(basket.getByRole('button', { name: 'Rà soát giỏ' })).toBeVisible();
  await basket.getByRole('button', { name: 'Rà soát giỏ' }).click();
  const dockReview = page.getByRole('dialog', { name: 'Rà soát Giỏ Hamper' });
  await expect(dockReview).toBeVisible();
  await expect(dockReview.locator('.display-hamper__review-gift-set-lines > div')).toHaveCount(8);
  await dockReview.getByRole('button', { name: 'Đóng rà soát' }).click();
  await expect(dockReview).toHaveCount(0);

  await search.fill('HMP PHASE 2B SECOND PRODUCT');
  const second = page.locator('.display-hamper__result').filter({ hasText: 'HMP PHASE 2B SECOND PRODUCT' });
  await expect(second).toBeVisible();
  await settleSearchResultInteraction(page, second, second);

  detail = page.getByRole('dialog', { name: 'HMP PHASE 2B SECOND PRODUCT' });
  await expect(detail).toBeVisible();
  await settleDialogMotion(page, detail);
  const withBasketGeometry = await detail.evaluate((element) => {
    const dialog = element.getBoundingClientRect();
    const sheet = element.querySelector('.display-hamper__sheet')!.getBoundingClientRect();
    const rail = element.querySelector('.display-hamper__detail-basket-rail')!.getBoundingClientRect();
    const basket = element.querySelector('.display-hamper-basket')!.getBoundingClientRect();
    return {
      dialog: { left: dialog.left, right: dialog.right, bottom: dialog.bottom },
      sheet: { left: sheet.left, right: sheet.right, bottom: sheet.bottom, width: sheet.width },
      rail: { left: rail.left, right: rail.right, bottom: rail.bottom, width: rail.width },
      basket: { left: basket.left, right: basket.right, bottom: basket.bottom, width: basket.width, height: basket.height },
      dialogWidth: dialog.width, sheetWidth: sheet.width, railWidth: rail.width,
      hasBasket: element.getAttribute('data-detail-has-basket'),
    };
  });
  expect(withBasketGeometry.hasBasket).toBe('true');
  expect(withBasketGeometry.dialogWidth).toBeGreaterThan(emptyBasketGeometry.dialogWidth);
  expect(withBasketGeometry.sheetWidth).toBeCloseTo(emptyBasketGeometry.sheetWidth, -1);
  expect(withBasketGeometry.railWidth).toBeGreaterThanOrEqual(300);
  expect(withBasketGeometry.rail.left).toBeGreaterThan(withBasketGeometry.sheet.right, 'Desktop Basket is positioned to the right of Product Detail');
  expect(withBasketGeometry.rail.right).toBeCloseTo(withBasketGeometry.dialog.right, 0);
  expect(withBasketGeometry.basket.right).toBeCloseTo(withBasketGeometry.rail.right, 0);
  expect(withBasketGeometry.basket.bottom).toBeCloseTo(withBasketGeometry.sheet.bottom, 0, 'Basket and Detail share a bottom alignment');
  expect(withBasketGeometry.basket.height).toBeGreaterThan(56, 'Basket summary remains fully visible');
  expect(withBasketGeometry.basket.bottom).toBeLessThanOrEqual(withBasketGeometry.dialog.bottom + 1);

  const detailBasket = detail.locator('.display-hamper-basket');
  await detailBasket.locator('.display-hamper-basket__summary').click();
  await settleBasketMotion(page);
  const detailBasketGeometry = await detailBasket.evaluate((element) => {
    const root = element as HTMLElement;
    const lines = root.querySelector<HTMLElement>('.display-hamper-basket__lines')!;
    const footer = root.querySelector<HTMLElement>('.display-hamper-basket__footer')!;
    const rootRect = root.getBoundingClientRect();
    const linesRect = lines.getBoundingClientRect();
    const footerRect = footer.getBoundingClientRect();
    return {
      rootHeight: rootRect.height,
      rootBottom: rootRect.bottom,
      linesHeight: lines.clientHeight,
      linesScrollHeight: lines.scrollHeight,
      linesOverflowY: getComputedStyle(lines).overflowY,
      footerTop: footerRect.top,
      footerBottom: footerRect.bottom,
      linesBottom: linesRect.bottom,
      footerVisible: footerRect.height > 0 && footerRect.top >= rootRect.top && footerRect.bottom <= rootRect.bottom,
    };
  });
  expect(detailBasketGeometry.rootHeight).toBeGreaterThan(80);
  expect(detailBasketGeometry.linesOverflowY).toBe('auto');
  expect(detailBasketGeometry.linesScrollHeight).toBeGreaterThan(detailBasketGeometry.linesHeight);
  expect(detailBasketGeometry.footerVisible, 'Detail-context Basket review action remains pinned inside its rail').toBe(true);
  expect(detailBasketGeometry.footerTop).toBeGreaterThanOrEqual(detailBasketGeometry.linesBottom - 1);
  await expect(detailBasket.getByRole('button', { name: 'Rà soát giỏ' })).toBeVisible();

  // The Detail rail must expose the same per-line controls as the Search dock.
  const detailLines = detailBasket.locator('.display-hamper-basket__lines');
  await page.mouse.move((await detailLines.boundingBox())!.x + 40, (await detailLines.boundingBox())!.y + 40);
  await page.mouse.wheel(0, 1600);
  const detailLastLine = detailBasket.locator('.display-hamper-basket__line').last();
  await expect(detailLastLine.getByRole('button', { name: /Tăng số lượng/ })).toBeVisible();
  await expect(detailLastLine.getByRole('button', { name: /Giảm số lượng/ })).toBeVisible();
  const detailQuantity = detailLastLine.locator('[data-display-line-quantity]');
  const detailQuantityBefore = Number(await detailQuantity.textContent());
  await detailLastLine.getByRole('button', { name: /Tăng số lượng/ }).click();
  await expect(detailQuantity).toHaveText(String(detailQuantityBefore + 1));
  await detailLastLine.getByRole('button', { name: /Giảm số lượng/ }).click();
  await expect(detailQuantity).toHaveText(String(detailQuantityBefore));

  expect(withBasketGeometry.basket.left).toBeGreaterThanOrEqual(withBasketGeometry.dialog.left - 1);
  const desktopShadowState = await detail.evaluate((element) => {
    const backdrop = element.closest<HTMLElement>('.display-hamper__detail-backdrop')!;
    const rail = element.querySelector<HTMLElement>('.display-hamper__detail-basket-rail')!;
    const basket = element.querySelector<HTMLElement>('.display-hamper-basket')!;
    return {
      backdropOverflow: getComputedStyle(backdrop).overflow,
      railOverflow: getComputedStyle(rail).overflow,
      basketShadow: getComputedStyle(basket).boxShadow,
    };
  });
  expect(desktopShadowState.backdropOverflow, 'Desktop Detail backdrop must not crop Basket shadow').toBe('visible');
  expect(desktopShadowState.railOverflow, 'Desktop Basket rail must preserve outer shadow').toBe('visible');
  expect(desktopShadowState.basketShadow, 'Desktop Basket retains its elevation shadow').not.toBe('none');

  const exitingDetail = page.locator('.display-hamper__detail-dialog');
  await detail.getByRole('button', { name: 'Đóng chi tiết' }).click();
  await expect(exitingDetail).toHaveAttribute('data-detail-closing', 'true');
  await expect.poll(() => exitingDetail.evaluate((dialog) => dialog.getAnimations().some((animation) => animation.playState === 'running'))).toBe(true);
  await expect.poll(() => exitingDetail.evaluate((dialog) => Number(getComputedStyle(dialog).opacity))).toBeLessThan(1);
  const desktopExitState = await exitingDetail.evaluate((dialog) => ({
    opacity: Number(getComputedStyle(dialog).opacity),
    runningChildAnimations: dialog.querySelector('.display-hamper__sheet')!.getAnimations({ subtree: true })
      .filter((animation) => animation.playState === 'running').length,
  }));
  expect(desktopExitState.opacity).toBeGreaterThan(0);
  expect(desktopExitState.runningChildAnimations, 'Desktop child motion is frozen while the Detail surface exits').toBe(0);
  await expect(exitingDetail).toHaveCount(0);

});


test('Hamper special conditional promotion is distinct from a discount in Search and Detail', async ({ page }) => {
  await emulatePlatform(page, 'mobile', 390, 844);
  await seedAuthenticatedSession(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();
  await seedHamperFixture(page, 3);
  await page.locator('.seasonal-launcher--tet').click();
  await expect(page.locator('.seasonal-page--tet')).toBeVisible();
  await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
  await page.locator('.hamper-capability--display').click();
  await expect(page.locator('.display-hamper')).toBeVisible();

  const search = page.getByRole('textbox', { name: 'Tìm sản phẩm' });
  await search.fill('HMP PHASE 2B PRODUCT SPECIAL OFFER');
  const result = page.locator('.display-hamper__result[data-display-result-id="gold:00012347"]');
  await expect(result).toBeVisible();
  await expect(result.locator('[data-program-tag-anchor]')).toContainText('CTKM');
  await expect(result.locator('[data-special-promotion-surface]')).toContainText('MUA 2 TẶNG 1');
  await expect(result.locator('.display-search-result__discount')).toHaveCount(0);
  const searchStock = await result.locator('.display-search-result__availability').evaluate((row) => {
    const state = row.querySelector<HTMLElement>('.display-hamper__stock-status')!;
    const quantity = row.querySelector<HTMLElement>('.display-hamper__stock-quantity-tag')!;
    const stateRect = state.getBoundingClientRect();
    const quantityRect = quantity.getBoundingClientRect();
    return {
      centerDelta: Math.abs((stateRect.top + stateRect.height / 2) - (quantityRect.top + quantityRect.height / 2)),
      stateSize: Number.parseFloat(getComputedStyle(state).fontSize),
      quantitySize: Number.parseFloat(getComputedStyle(quantity).fontSize),
    };
  });
  expect(searchStock.centerDelta, 'Search stock label and quantity remain on one line').toBeLessThanOrEqual(2);
  expect(searchStock.quantitySize, 'Search stock quantity is the visual anchor').toBeGreaterThan(searchStock.stateSize);
  await settleSearchResultInteraction(page, result, result);

  const detail = page.getByRole('dialog', { name: 'HMP PHASE 2B PRODUCT SPECIAL OFFER' });
  await expect(detail).toBeVisible();
  await expect(detail.locator('.display-hamper__detail-program-tags')).toContainText('CTKM');
  await expect(detail.locator('[data-special-promotion-surface]')).toContainText('MUA 2 TẶNG 1');
  await expect(detail.locator('.display-hamper__discount-detail')).toHaveCount(0);
  await expect(detail.locator('.display-hamper__detail-price-value')).toContainText('Giá áp dụng');
  const detailStock = await detail.locator('.display-hamper__detail-stock-value').evaluate((row) => {
    const state = row.querySelector<HTMLElement>('[data-detail-motion="stock-state"]')!;
    const quantity = row.querySelector<HTMLElement>('.display-hamper__stock-quantity-tag')!;
    const stateRect = state.getBoundingClientRect();
    const quantityRect = quantity.getBoundingClientRect();
    return {
      centerDelta: Math.abs((stateRect.top + stateRect.height / 2) - (quantityRect.top + quantityRect.height / 2)),
      stateSize: Number.parseFloat(getComputedStyle(state).fontSize),
      quantitySize: Number.parseFloat(getComputedStyle(quantity).fontSize),
    };
  });
  expect(detailStock.centerDelta, 'Detail stock label and quantity remain on one line').toBeLessThanOrEqual(2);
  expect(detailStock.quantitySize, 'Detail stock quantity is the visual anchor').toBeGreaterThan(detailStock.stateSize);
  const promotion = detail.locator('[data-special-promotion-surface]');
  const promotionGeometry = await promotion.evaluate((element) => ({
    width: element.getBoundingClientRect().width,
    parentWidth: element.parentElement!.getBoundingClientRect().width,
  }));
  expect(promotionGeometry.width, 'Special offer context stays within its commercial surface').toBeLessThanOrEqual(promotionGeometry.parentWidth);
});

for (const platform of ['desktop', 'mobile'] as const) {
  test(`Hamper Search Quick Add persists one shared Working State on ${platform}`, async ({ page }) => {
    test.setTimeout(120_000);
    const runtimeErrors: string[] = [];
    page.on('pageerror', (error) => runtimeErrors.push(error.message));
    await emulatePlatform(page, platform, platform === 'desktop' ? 1440 : 390, platform === 'desktop' ? 900 : 844);
    await seedAuthenticatedSession(page);
    await page.setViewportSize({ width: platform === 'desktop' ? 1440 : 390, height: platform === 'desktop' ? 900 : 844 });
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.home-main')).toBeVisible();

    const fixture = await seedHamperFixture(page);
    await page.locator('.seasonal-launcher--tet').click();
    await expect(page.locator('.seasonal-page--tet')).toBeVisible();
    await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
    await expect(page.locator('.hamper-workspace')).toBeVisible();
    await page.locator('.hamper-capability--display').click();
    await expect(page.locator('.display-hamper')).toHaveAttribute('aria-busy', 'false');

    const search = page.getByRole('textbox', { name: 'Tìm sản phẩm' });
    await search.fill('HMP PHASE 2B PRODUCT');
    const result = page.locator('.display-hamper__result[data-display-result-id="gold:00012346"]');
    await expect(result).toBeVisible();

    await page.getByRole('button', { name: 'Mở các giỏ đã cất' }).click();
    const sessions = page.getByRole('dialog', { name: 'Các giỏ đã cất', exact: true });
    await expect(sessions).toBeVisible();
    await sessions.getByRole('button', { name: /Tiếp tục giỏ này/ }).click();
    const basket = page.locator('.display-hamper-basket');
    await expect(basket).toBeVisible();
    await expect(basket).toContainText('1 mặt hàng · 1 đơn vị');

    const add = result.getByRole('button', { name: 'Thêm HMP PHASE 2B SECOND PRODUCT vào giỏ' });
    await expect(add).toBeEnabled();
    await add.click();
    await expect(result.getByRole('button', { name: 'HMP PHASE 2B SECOND PRODUCT đã có trong giỏ' })).toBeDisabled();
    await expect(basket).toContainText('2 mặt hàng · 2 đơn vị');
    await expect(search).toHaveValue('HMP PHASE 2B PRODUCT');
    await expect(page.getByRole('dialog', { name: 'HMP PHASE 2B SECOND PRODUCT' })).toHaveCount(0);

    const readBack = async () => page.evaluate(async (userId) => {
      const module = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
      const state = await module.readDisplayActiveWorkingState(userId);
      const added = state?.lines.find((line: { rowId: string }) => line.rowId === 'gold:00012346');
      return state && added ? {
        sessionId: state.sessionId,
        lineCount: state.lines.length,
        quantity: added.quantity,
        appliedUnitPrice: added.appliedUnitPrice,
        stockAtSelection: added.stockAtSelection,
        sourceFingerprint: added.sourceFingerprint,
      } : null;
    }, fixture.userId);
    await expect.poll(readBack).toEqual({
      sessionId: fixture.sessionId,
      lineCount: 2,
      quantity: 1,
      appliedUnitPrice: 50_000,
      stockAtSelection: 7,
      sourceFingerprint: expect.any(String),
    });

    await basket.locator('.display-hamper-basket__summary').click();
    const basketLine = basket.locator('.display-hamper-basket__line[data-display-line-row="gold:00012346"]');
    await expect(basketLine).toBeVisible();
    await basketLine.getByRole('button', { name: 'Tăng số lượng HMP PHASE 2B SECOND PRODUCT' }).click();
    await expect(basket).toContainText('2 mặt hàng · 3 đơn vị');
    await expect.poll(readBack).toMatchObject({ sessionId: fixture.sessionId, lineCount: 2, quantity: 2 });
    await basketLine.getByRole('button', { name: 'Giảm số lượng HMP PHASE 2B SECOND PRODUCT' }).click();
    await expect(basket).toContainText('2 mặt hàng · 2 đơn vị');
    await expect.poll(readBack).toMatchObject({ sessionId: fixture.sessionId, lineCount: 2, quantity: 1 });
    expect(runtimeErrors, platform + ' Search Quick Add runtime errors').toEqual([]);
  });
}

for (const platform of ['desktop', 'mobile'] as const) {
  test(`Hamper Search keyboard actions open Detail from the card and keep Quick Add separate on ${platform}`, async ({ page }) => {
    test.setTimeout(120_000);
    await emulatePlatform(page, platform, platform === 'desktop' ? 1440 : 390, platform === 'desktop' ? 900 : 844);
    await seedAuthenticatedSession(page);
    await page.setViewportSize({ width: platform === 'desktop' ? 1440 : 390, height: platform === 'desktop' ? 900 : 844 });
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.home-main')).toBeVisible();

    await seedHamperFixture(page);
    await page.locator('.seasonal-launcher--tet').click();
    await expect(page.locator('.seasonal-page--tet')).toBeVisible();
    await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
    await page.locator('.hamper-capability--display').click();
    await expect(page.locator('.display-hamper')).toHaveAttribute('aria-busy', 'false');

    const search = page.getByRole('textbox', { name: 'Tìm sản phẩm' });
    await search.fill('HMP PHASE 2B SECOND PRODUCT');
    const result = page.locator('.display-hamper__result[data-display-result-id="gold:00012346"]');
    await expect(result).toBeVisible();

    const add = result.getByRole('button', { name: 'Thêm HMP PHASE 2B SECOND PRODUCT vào giỏ' });
    await add.focus();
    await expect(add).toBeFocused();
    await page.keyboard.press('Enter');
    const accepted = result.getByRole('button', { name: 'HMP PHASE 2B SECOND PRODUCT đã có trong giỏ' });
    await expect(accepted).toBeDisabled();
    await expect(page.locator('.display-hamper-basket')).toContainText('1 mặt hàng · 1 đơn vị');

    await result.focus();
    await expect(result).toBeFocused();
    await page.keyboard.press('Enter');
    const detail = page.getByRole('dialog', { name: 'HMP PHASE 2B SECOND PRODUCT' });
    await expect(detail).toBeVisible();
    await expect(detail.locator('[data-dialog-initial-focus]')).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(detail).toHaveCount(0);
    // Mobile restores keyboard focus to the persistent Search field; Desktop
    // restores it to the exact result card that opened Product Detail.
    await expect(platform === 'mobile' ? search : result).toBeFocused();
  });
}


async function verifySearchReducedMotion(
  page: import('@playwright/test').Page,
  platform: 'desktop' | 'mobile',
  width: number,
  height: number,
) {
  await emulatePlatform(page, platform, width, height);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await seedAuthenticatedSession(page);
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();
  const fixture = await seedHamperFixture(page);
  await page.locator('.seasonal-launcher--tet').click();
  await expect(page.locator('.seasonal-page--tet')).toBeVisible();
  await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
  await page.locator('.hamper-capability--display').click();
  await expect(page.locator('.display-hamper')).toBeVisible();

  // Quick Add is scoped to the active Gift Set. A new Session intentionally
  // starts without one, so establish the business context through the same
  // first-Gift-Set action a staff member must use in the runtime.
  const createGiftSet = platform === 'mobile'
    ? page.getByRole('button', { name: 'Tạo bộ', exact: true })
    : page.getByRole('button', { name: 'Tạo bộ Hamper đầu tiên' });
  await expect(createGiftSet).toBeVisible();
  await createGiftSet.click();
  if (platform === 'mobile') {
    // The mobile composition intentionally stays compact after creation.
    // Expand it to verify the created Gift Set, then return to the compact
    // state before focusing Search (which also collapses the composition).
    const compositionToggle = page.getByRole('button', { name: 'Các bộ', exact: true });
    await expect(compositionToggle).toBeVisible();
    await compositionToggle.click();
    await expect(page.locator('.display-hamper__gift-card.is-active')).toBeVisible();
    await page.getByRole('button', { name: 'Thu gọn', exact: true }).click();
  } else {
    await expect(page.locator('.display-hamper__gift-card.is-active')).toBeVisible();
  }

  const search = page.getByRole('textbox', { name: 'Tìm sản phẩm' });
  await search.fill('HMP PHASE 2B SECOND PRODUCT');
  const result = page.locator('.display-hamper__result[data-display-result-id="gold:00012346"]');
  await expect(result).toBeVisible();
  const add = result.getByRole('button', { name: 'Thêm HMP PHASE 2B SECOND PRODUCT vào giỏ' });
  // Workspace readiness depends on the device-local scope and IndexedDB session
  // index. Wait for the real Quick Add control to become actionable before
  // synthesizing a pointer press, rather than pressing a disabled button.
  await expect(add).toBeEnabled();
  // The pointer test uses physical coordinates, so first bring the real control into the viewport.
  // boundingBox() alone does not scroll a nested Search surface into view.
  await add.scrollIntoViewIfNeeded();
  const addBox = await add.boundingBox();
  expect(addBox, 'Quick Add control has a measurable hit target').not.toBeNull();
  await page.mouse.move(addBox!.x + addBox!.width / 2, addBox!.y + addBox!.height / 2);
  await page.mouse.down();
  expect(await add.evaluate((element) => getComputedStyle(element).transform), 'Reduced Motion removes pressed scale on Quick Add').toBe('none');
  await page.mouse.up();
  const basket = page.locator('.display-hamper-basket');
  // Assert the accepted business mutation and durable device checkpoint;
  // button copy is presentation, not the source of truth for Quick Add.
  await expect(basket).toContainText('HMP PHASE 2B SECOND PRODUCT');
  await expect(basket).toContainText('1 mặt hàng · 1 đơn vị');
  await expect(result.locator('button.display-search-result__add')).toBeDisabled();
  await expect.poll(async () => page.evaluate(async (userId) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const state = await display.readDisplayActiveWorkingState(userId);
    const active = state?.context?.giftSets.find((giftSet: { id: string }) => giftSet.id === state.context.activeGiftSetId);
    return active?.lines.find((line: { rowId: string }) => line.rowId === 'gold:00012346')?.quantity ?? 0;
  }, fixture.userId)).toBe(1);
}

test('Hamper Desktop Search controls honor Reduced Motion during pointer press', async ({ page }) => {
  await verifySearchReducedMotion(page, 'desktop', 1440, 900);
});

test('Hamper Mobile Search controls honor Reduced Motion during touch-sized pointer press', async ({ page }) => {
  await verifySearchReducedMotion(page, 'mobile', 390, 844);
});


test('Hamper Gift Sets stay in one Session and scope Basket to the selected Gift Set', async ({ page }) => {
  test.setTimeout(90_000);
  await emulatePlatform(page, 'desktop', 1440, 900);
  await seedAuthenticatedSession(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();
  const fixture = await seedHamperFixture(page);
  await page.locator('.seasonal-launcher--tet').click();
  await expect(page.locator('.seasonal-page--tet')).toBeVisible();
  await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
  await page.locator('.hamper-capability--display').click();
  await expect(page.locator('.display-hamper')).toBeVisible();

  const composition = page.locator('.display-hamper__composition');
  await expect(composition.getByRole('heading', { name: 'Các bộ Hamper đang làm' })).toBeVisible();
  await composition.getByRole('button', { name: 'Tạo bộ Hamper đầu tiên' }).click();
  const cards = composition.locator('.display-hamper__gift-card');
  await expect(cards).toHaveCount(1);
  await expect(cards.nth(0).locator('.display-hamper__gift-card-select')).toHaveAttribute('aria-pressed', 'true');
  await composition.getByRole('button', { name: 'Thêm bộ Hamper' }).click();
  await expect(cards).toHaveCount(2);

  const first = cards.nth(0);
  const second = cards.nth(1);
  await expect(first).toContainText('Hamper 1');
  await expect(second).toContainText('Hamper 2');
  await second.locator('.display-hamper__gift-card-select').click();
  await expect(second.locator('.display-hamper__gift-card-select')).toHaveAttribute('aria-pressed', 'true');
  await expect(first.locator('.display-hamper__gift-card-select')).toHaveAttribute('aria-pressed', 'false');
  await second.getByRole('button', { name: 'Tăng số lượng Hamper 2' }).click();
  await expect(second.locator('.display-hamper__quantity-stepper strong')).toHaveText('2');

  const search = page.getByRole('textbox', { name: 'Tìm sản phẩm' });
  await search.fill('HMP PHASE 2B SECOND PRODUCT');
  const secondResult = page.locator('.display-hamper__result[data-display-result-id="gold:00012346"]');
  const secondAdd = secondResult.getByRole('button', { name: 'Thêm HMP PHASE 2B SECOND PRODUCT vào giỏ' });
  await expect(secondAdd).toBeEnabled();
  await secondAdd.click();
  const basket = page.locator('.display-hamper-basket');
  await expect(basket).toContainText('HMP PHASE 2B SECOND PRODUCT');
  await expect(basket).not.toContainText('HMP PHASE 2B PRODUCT');

  await first.locator('.display-hamper__gift-card-select').click();
  await search.fill('HMP PHASE 2B PRODUCT');
  const firstResult = page.locator('.display-hamper__result[data-display-result-id="gold:00012345"]');
  const firstAdd = firstResult.getByRole('button', { name: 'Thêm HMP PHASE 2B PRODUCT vào giỏ' });
  await expect(firstAdd).toBeEnabled();
  await firstAdd.click();
  await expect(basket).toContainText('HMP PHASE 2B PRODUCT');
  await expect(basket).not.toContainText('HMP PHASE 2B SECOND PRODUCT');

  await second.getByRole('button', { name: 'Xóa Hamper 2' }).click();
  const removeConfirmation = composition.getByRole('alertdialog');
  await expect(removeConfirmation).toContainText('Xóa bộ Hamper này?');
  await expect(removeConfirmation).toContainText('Các bộ Hamper còn lại không bị ảnh hưởng');
  await removeConfirmation.getByRole('button', { name: 'Giữ lại' }).click();
  await expect(cards).toHaveCount(2);
  await second.getByRole('button', { name: 'Xóa Hamper 2' }).click();
  await composition.getByRole('alertdialog').getByRole('button', { name: 'Xóa bộ Hamper' }).click();
  await expect(cards).toHaveCount(1);
  await expect(first).toContainText('1 mặt hàng · 1 sản phẩm mỗi Hamper');
  await expect(basket).toContainText('HMP PHASE 2B PRODUCT');
  await expect(basket).not.toContainText('HMP PHASE 2B SECOND PRODUCT');
  await expect(page.getByRole('button', { name: 'Mở các giỏ đã cất' })).toBeVisible();

  // Both Gift Sets belonged to one local session; deleting one must preserve
  // the remaining Gift Set's own product line in the active context.
  await expect.poll(async () => page.evaluate(async (userId) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const state = await display.readDisplayActiveWorkingState(userId);
    const giftSets = state?.context?.giftSets ?? [];
    return {
      giftSetCount: giftSets.length,
      retainedProduct: giftSets[0]?.lines.some((line: { rowId: string }) => line.rowId === 'gold:00012345') ?? false,
    };
  }, fixture.userId)).toEqual({ giftSetCount: 1, retainedProduct: true });
});


test('Hamper v2 IndexedDB migration preserves active and retained multi-line work, then round-trips a multi-Gift-Set session', async ({ page }) => {
  await seedAuthenticatedSession(page);
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  const result = await page.evaluate(async (userId) => {
    const databaseName = 'retailos-hamper-display-cache';
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.deleteDatabase(databaseName);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error ?? new Error('Could not clear isolated Hamper database.'));
      request.onblocked = () => reject(new Error('Hamper database remained open before migration fixture setup.'));
    });

    const line = {
      rowId: 'gold:00012345',
      name: 'Legacy product',
      goldcode: '00012345',
      barcode: '8931234567890',
      quantity: 3,
      appliedUnitPrice: 42000,
      regularUnitPrice: 50000,
      discountPercentage: 16,
      rawDisplayPrice: '42.000',
      promotionNote: null,
      pricePresentation: 'single',
      sourceFingerprint: 'legacy-source-fingerprint',
      stockAtSelection: 8,
      sourceMissing: false,
      sourceChanged: false,
    };
    const createdAt = '2026-12-19T08:00:00.000Z';
    const active = {
      userId, sessionId: 'hmp-r2-v2-active', createdAt, updatedAt: createdAt,
      sourceReleaseId: 'legacy-release', sourceSnapshotDate: '2026-12-19', lines: [line],
    };
    const retained = {
      ...active, sessionId: 'hmp-r2-v2-retained', retainedAt: createdAt,
      lines: [{ ...line, quantity: 2 }],
    };

    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open(databaseName, 2);
      request.onupgradeneeded = () => {
        const db = request.result;
        db.createObjectStore('working-active', { keyPath: 'userId' });
        const sessions = db.createObjectStore('working-sessions', { keyPath: ['userId', 'sessionId'] });
        sessions.createIndex('by-user', 'userId', { unique: false });
      };
      request.onerror = () => reject(request.error ?? new Error('Could not create v2 migration fixture.'));
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction(['working-active', 'working-sessions'], 'readwrite');
        tx.objectStore('working-active').put(active);
        tx.objectStore('working-sessions').put(retained);
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => reject(tx.error ?? new Error('Could not seed v2 Working State records.'));
        tx.onabort = () => reject(tx.error ?? new Error('v2 Working State seed aborted.'));
      };
    });

    const module = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const migratedActive = await module.readDisplayActiveWorkingState(userId);
    const migratedSessions = await module.listDisplayWorkingSessions(userId);
    const version = await new Promise<number>((resolve, reject) => {
      const request = indexedDB.open(databaseName);
      request.onsuccess = () => { const db = request.result; const value = db.version; db.close(); resolve(value); };
      request.onerror = () => reject(request.error ?? new Error('Could not verify upgraded database version.'));
    });

    const secondLine = { ...line, rowId: 'gold:00012346', name: 'Second product', quantity: 1 };
    const context = {
      id: 'hmp-r2-roundtrip-context',
      requestedHamperQuantity: 3,
      budgetPerHamper: 100000,
      activeGiftSetId: 'hmp-r2-gift-set-b',
      giftSets: [
        { id: 'hmp-r2-gift-set-a', name: 'Hamper A', physicalQuantity: 2, budgetOverridePerHamper: null, lines: [line] },
        { id: 'hmp-r2-gift-set-b', name: 'Hamper B', physicalQuantity: 1, budgetOverridePerHamper: 120000, lines: [secondLine] },
      ],
    };
    const multiSetSession = {
      userId, sessionId: 'hmp-r2-multi-gift-set-retained', createdAt, updatedAt: createdAt,
      sourceReleaseId: 'legacy-release', sourceSnapshotDate: '2026-12-19',
      lines: [line, secondLine], context, retainedAt: createdAt,
    };
    await module.saveDisplayWorkingSession(multiSetSession);
    const roundTrip = await module.readDisplayWorkingSession(userId, multiSetSession.sessionId);
    return {
      version,
      active: migratedActive ? {
        sessionId: migratedActive.sessionId,
        quantity: migratedActive.lines[0]?.quantity,
        contextId: migratedActive.context?.id,
        giftSetId: migratedActive.context?.giftSets[0]?.id,
      } : null,
      retained: migratedSessions.map((session: { sessionId: string; context?: { giftSets: Array<{ lines: unknown[] }> } }) => ({
        sessionId: session.sessionId,
        lineCount: session.context?.giftSets.reduce((count, giftSet) => count + giftSet.lines.length, 0) ?? 0,
      })),
      roundTrip: roundTrip ? {
        contextId: roundTrip.context?.id,
        activeGiftSetId: roundTrip.context?.activeGiftSetId,
        giftSets: roundTrip.context?.giftSets.map((giftSet: { id: string; physicalQuantity: number; budgetOverridePerHamper: number | null; lines: Array<{ rowId: string; quantity: number }> }) => ({
          id: giftSet.id,
          physicalQuantity: giftSet.physicalQuantity,
          budgetOverridePerHamper: giftSet.budgetOverridePerHamper,
          lines: giftSet.lines.map((entry) => ({ rowId: entry.rowId, quantity: entry.quantity })),
        })),
      } : null,
    };
  }, authTestProfiles.owner.userId);

  expect(result.version).toBe(5);
  expect(result.active).toEqual({
    sessionId: 'hmp-r2-v2-active',
    quantity: 3,
    contextId: 'context:hmp-r2-v2-active',
    giftSetId: 'gift-set:hmp-r2-v2-active',
  });
  expect(result.retained).toContainEqual({ sessionId: 'hmp-r2-v2-retained', lineCount: 1 });
  expect(result.roundTrip).toEqual({
    contextId: 'hmp-r2-roundtrip-context',
    activeGiftSetId: 'hmp-r2-gift-set-b',
    giftSets: [
      { id: 'hmp-r2-gift-set-a', physicalQuantity: 2, budgetOverridePerHamper: null, lines: [{ rowId: 'gold:00012345', quantity: 3 }] },
      { id: 'hmp-r2-gift-set-b', physicalQuantity: 1, budgetOverridePerHamper: 120000, lines: [{ rowId: 'gold:00012346', quantity: 1 }] },
    ],
  });
});

test('Hamper active Working State lease isolates two browser tabs and allows one takeover after expiry', async ({ page }) => {
  await seedAuthenticatedSession(page);
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  const secondPage = await page.context().newPage();
  await secondPage.goto(page.url(), { waitUntil: 'domcontentloaded' });
  try {
    const userId = authTestProfiles.owner.userId;
    const base = await page.evaluate(async (userId) => {
      const module = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
      await module.clearDisplayWorkingState(userId);
      const now = new Date().toISOString();
      const line = {
        rowId: 'gold:00012345', name: 'Lease product', goldcode: '00012345', barcode: '8931234567890',
        quantity: 1, appliedUnitPrice: 10000, regularUnitPrice: 10000, discountPercentage: null,
        rawDisplayPrice: '10000', promotionNote: null, pricePresentation: 'single',
        sourceFingerprint: 'lease-source', stockAtSelection: 5, sourceMissing: false,
      };
      const state = {
        userId, sessionId: 'hmp-r2-lease-session', createdAt: now, updatedAt: now,
        sourceReleaseId: 'lease-release', sourceSnapshotDate: '2026-12-19', lines: [line],
        writerId: 'writer-tab-a', leaseExpiresAt: new Date(Date.now() + 60_000).toISOString(),
      };
      await module.saveDisplayActiveWorkingState(state);
      return state;
    }, userId);

    const liveLeaseBlocked = await secondPage.evaluate(async (state) => {
      const module = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
      try {
        await module.saveDisplayActiveWorkingState({
          ...state, writerId: 'writer-tab-b', updatedAt: new Date().toISOString(),
          lines: state.lines.map((line: { quantity: number }) => ({ ...line, quantity: 9 })),
        });
        return false;
      } catch { return true; }
    }, base);

    await page.evaluate(async (state) => {
      const module = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
      await module.saveDisplayActiveWorkingState({ ...state, leaseExpiresAt: 'not-a-date' });
    }, base);
    const malformedLeaseBlocked = await secondPage.evaluate(async (state) => {
      const module = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
      try {
        await module.saveDisplayActiveWorkingState({ ...state, writerId: 'writer-tab-b' });
        return false;
      } catch { return true; }
    }, base);

    await page.evaluate(async (state) => {
      const module = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
      await module.saveDisplayActiveWorkingState({
        ...state, leaseExpiresAt: new Date(Date.now() - 1_000).toISOString(),
      });
    }, base);
    const contenderA = { ...base, writerId: 'writer-tab-a2', leaseExpiresAt: new Date(Date.now() + 60_000).toISOString() };
    const contenderB = { ...base, writerId: 'writer-tab-b', leaseExpiresAt: new Date(Date.now() + 60_000).toISOString(), lines: base.lines.map((line: { quantity: number }) => ({ ...line, quantity: 7 })) };
    const attempts = await Promise.all([
      page.evaluate(async (state) => {
        const module = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
        try { await module.saveDisplayActiveWorkingState(state); return 'fulfilled'; } catch { return 'rejected'; }
      }, contenderA),
      secondPage.evaluate(async (state) => {
        const module = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
        try { await module.saveDisplayActiveWorkingState(state); return 'fulfilled'; } catch { return 'rejected'; }
      }, contenderB),
    ]);
    const finalState = await page.evaluate(async (userId) => {
      const module = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
      return module.readDisplayActiveWorkingState(userId);
    }, userId);

    expect(liveLeaseBlocked).toBe(true);
    expect(malformedLeaseBlocked).toBe(true);
    expect(attempts.filter((entry) => entry === 'fulfilled')).toHaveLength(1);
    expect(attempts.filter((entry) => entry === 'rejected')).toHaveLength(1);
    expect(['writer-tab-a2', 'writer-tab-b']).toContain(finalState?.writerId);
    expect([1, 7]).toContain(finalState?.lines[0]?.quantity);
  } finally {
    await secondPage.close();
  }
});

test('Hamper explicitly resumes the complete multi-Gift-Set Context from a retained session', async ({ page }) => {
  test.setTimeout(120_000);
  await emulatePlatform(page, 'desktop', 1440, 900);
  await seedAuthenticatedSession(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();
  const fixture = await seedHamperFixture(page);

  await page.evaluate(async ({ userId, activeSessionId }) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const active = await display.readDisplayActiveWorkingState(userId);
    const catalog = await display.getDisplayCatalogSnapshot();
    if (!active?.lines[0] || !catalog) throw new Error('R2 retained-session fixture prerequisites are missing.');
    const secondProduct = catalog.products.find((product: { goldcode: string }) => product.goldcode === '00012346');
    if (!secondProduct) throw new Error('R2 second Gift Set source product is missing.');
    await display.clearDisplayActiveWorkingState(userId, activeSessionId);
    const secondLine = {
      rowId: secondProduct.rowId,
      name: secondProduct.name,
      goldcode: secondProduct.goldcode,
      barcode: secondProduct.barcode,
      quantity: 2,
      appliedUnitPrice: secondProduct.displayPrice.effectiveUnitPrice,
      regularUnitPrice: secondProduct.displayPrice.regularUnitPrice,
      discountPercentage: secondProduct.displayPrice.discountPercentage,
      rawDisplayPrice: secondProduct.displayPrice.raw,
      promotionNote: secondProduct.displayPrice.promotionNote,
      pricePresentation: secondProduct.displayPrice.presentation,
      sourceFingerprint: secondProduct.sourceFingerprint,
      stockAtSelection: secondProduct.stock,
      sourceMissing: false,
    };
    const firstLine = { ...active.lines[0], quantity: 3 };
    const context = {
      id: 'hmp-r2-resume-context',
      requestedHamperQuantity: 3,
      budgetPerHamper: 90000,
      activeGiftSetId: 'hmp-r2-resume-set-b',
      giftSets: [
        { id: 'hmp-r2-resume-set-a', name: 'Hamper R2 A', physicalQuantity: 2, budgetOverridePerHamper: null, lines: [firstLine] },
        { id: 'hmp-r2-resume-set-b', name: 'Hamper R2 B', physicalQuantity: 1, budgetOverridePerHamper: 110000, lines: [secondLine] },
      ],
    };
    await display.saveDisplayWorkingSession({
      userId,
      sessionId: 'hmp-r2-resume-retained',
      createdAt: active.createdAt,
      updatedAt: new Date().toISOString(),
      retainedAt: new Date().toISOString(),
      sourceReleaseId: active.sourceReleaseId,
      sourceSnapshotDate: active.sourceSnapshotDate,
      lines: [firstLine, secondLine],
      context,
    });
  }, { userId: fixture.userId, activeSessionId: fixture.sessionId });

  await page.locator('.seasonal-launcher--tet').click();
  await expect(page.locator('.seasonal-page--tet')).toBeVisible();
  await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
  await page.locator('.hamper-capability--display').click();
  await expect(page.locator('.display-hamper')).toBeVisible();
  await expect(page.locator('.display-hamper__gift-card')).toHaveCount(0);

  await page.getByRole('button', { name: 'Mở các giỏ đã cất' }).click();
  const sessions = page.getByRole('dialog', { name: 'Các giỏ đã cất', exact: true });
  await expect(sessions).toBeVisible();
  const retained = sessions.locator('.display-hamper__session-row').filter({ hasText: '2 bộ Hamper · 2 mặt hàng' });
  await expect(retained).toBeVisible();
  await retained.click();

  const cards = page.locator('.display-hamper__gift-card');
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0)).toContainText('Hamper R2 A');
  await expect(cards.nth(1)).toContainText('Hamper R2 B');
  await expect(cards.nth(1).locator('.display-hamper__gift-card-select')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => page.evaluate(async (userId) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const state = await display.readDisplayActiveWorkingState(userId);
    return state?.context ? {
      contextId: state.context.id,
      activeGiftSetId: state.context.activeGiftSetId,
      giftSets: state.context.giftSets.map((giftSet: { id: string; physicalQuantity: number; lines: Array<{ rowId: string; quantity: number }> }) => ({
        id: giftSet.id,
        physicalQuantity: giftSet.physicalQuantity,
        lines: giftSet.lines.map((line) => ({ rowId: line.rowId, quantity: line.quantity })),
      })),
    } : null;
  }, fixture.userId)).toEqual({
    contextId: 'hmp-r2-resume-context',
    activeGiftSetId: 'hmp-r2-resume-set-b',
    giftSets: [
      { id: 'hmp-r2-resume-set-a', physicalQuantity: 2, lines: [{ rowId: fixture.rowId, quantity: 3 }] },
      { id: 'hmp-r2-resume-set-b', physicalQuantity: 1, lines: [{ rowId: 'gold:00012346', quantity: 2 }] },
    ],
  });
});


test('Hamper Session Switcher refuses to resume an interrupted checkpoint owned by another tab', async ({ page }) => {
  await emulatePlatform(page, 'desktop', 1440, 900);
  await seedAuthenticatedSession(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();
  const fixture = await seedHamperFixture(page);
  const ownerTab = await page.context().newPage();
  await ownerTab.goto(page.url(), { waitUntil: 'domcontentloaded' });
  try {
    await ownerTab.evaluate(async (userId) => {
      const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
      const active = await display.readDisplayActiveWorkingState(userId);
      if (!active) throw new Error('Expected interrupted checkpoint is missing.');
      await display.saveDisplayActiveWorkingState({
        ...active,
        writerId: 'hmp-r2-existing-owner-tab',
        leaseExpiresAt: new Date(Date.now() + 60_000).toISOString(),
      });
    }, fixture.userId);

    await page.locator('.seasonal-launcher--tet').click();
    await expect(page.locator('.seasonal-page--tet')).toBeVisible();
    await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
    await page.locator('.hamper-capability--display').click();
    await expect(page.locator('.display-hamper')).toBeVisible();
    await page.getByRole('button', { name: 'Mở các giỏ đã cất' }).click();
    const sessions = page.getByRole('dialog', { name: 'Các giỏ đã cất', exact: true });
    await expect(sessions).toBeVisible();
    await sessions.getByRole('button', { name: /Tiếp tục giỏ này/ }).click();

    await expect(sessions).toBeVisible();
    await expect(page.locator('.display-hamper__gift-card')).toHaveCount(0);
    await expect(page.locator('.display-hamper__notice[role="alert"]')).toContainText('Phần làm việc này đang được mở ở một cửa sổ khác. Hãy đóng cửa sổ kia rồi thử lại.');
    const owner = await ownerTab.evaluate(async (userId) => {
      const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
      const state = await display.readDisplayActiveWorkingState(userId);
      return { writerId: state?.writerId, quantity: state?.lines[0]?.quantity };
    }, fixture.userId);
    expect(owner).toEqual({ writerId: 'hmp-r2-existing-owner-tab', quantity: 1 });
  } finally {
    await ownerTab.close();
  }
});


test('Hamper same-tab reload retains writer identity and can resume its own active checkpoint', async ({ page }) => {
  await emulatePlatform(page, 'desktop', 1440, 900);
  await seedAuthenticatedSession(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();
  const fixture = await seedHamperFixture(page);

  const openDisplay = async () => {
    await page.locator('.seasonal-launcher--tet').click();
    await expect(page.locator('.seasonal-page--tet')).toBeVisible();
    await page.getByRole('button', { name: 'Mở không gian Hamper Kit' }).click();
    await page.locator('.hamper-capability--display').click();
    await expect(page.locator('.display-hamper')).toBeVisible();
  };
  await openDisplay();
  await page.getByRole('button', { name: 'Mở các giỏ đã cất' }).click();
  const firstSessions = page.getByRole('dialog', { name: 'Các giỏ đã cất', exact: true });
  await firstSessions.getByRole('button', { name: /Tiếp tục giỏ này/ }).click();
  await expect(page.locator('.display-hamper__gift-card')).toHaveCount(1);

  const firstOwner = await page.evaluate(async (userId) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const state = await display.readDisplayActiveWorkingState(userId);
    return state?.writerId ?? null;
  }, fixture.userId);
  expect(firstOwner).toBeTruthy();

  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.home-main')).toBeVisible();
  await openDisplay();
  await page.getByRole('button', { name: 'Mở các giỏ đã cất' }).click();
  const resumedSessions = page.getByRole('dialog', { name: 'Các giỏ đã cất', exact: true });
  await resumedSessions.getByRole('button', { name: /Tiếp tục giỏ này/ }).click();
  await expect(resumedSessions).toHaveCount(0);
  await expect(page.locator('.display-hamper__gift-card')).toHaveCount(1);
  await expect(page.locator('.display-hamper__notice[role="alert"]')).toHaveCount(0);

  const resumedOwner = await page.evaluate(async (userId) => {
    const display = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayHamperData.ts');
    const state = await display.readDisplayActiveWorkingState(userId);
    return state?.writerId ?? null;
  }, fixture.userId);
  expect(resumedOwner).toBe(firstOwner);
});


test('Hamper duplicated tab receives a distinct writer identity when sessionStorage is cloned', async ({ page }) => {
  await page.goto('./', { waitUntil: 'domcontentloaded' });
  const ownerWriterId = await page.evaluate(async () => {
    const identity = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayTabWriterIdentity.ts');
    return identity.claimDisplayTabWriterIdentity();
  });
  expect(ownerWriterId).toBeTruthy();

  const duplicateTab = await page.context().newPage();
  await duplicateTab.addInitScript(({ key, writerId }) => {
    sessionStorage.setItem(key, writerId);
  }, { key: 'retailos:hamper-display-writer-id', writerId: ownerWriterId });
  await duplicateTab.goto('./', { waitUntil: 'domcontentloaded' });
  const duplicateWriterId = await duplicateTab.evaluate(async () => {
    const identity = await import(/* @vite-ignore */ '/src/features/seasonal/hamper/displayTabWriterIdentity.ts');
    return identity.claimDisplayTabWriterIdentity();
  });

  expect(duplicateWriterId).toBeTruthy();
  expect(duplicateWriterId).not.toBe(ownerWriterId);
  expect(await page.evaluate(() => sessionStorage.getItem('retailos:hamper-display-writer-id'))).toBe(ownerWriterId);
  expect(await duplicateTab.evaluate(() => sessionStorage.getItem('retailos:hamper-display-writer-id'))).toBe(duplicateWriterId);

  await duplicateTab.close();
});
