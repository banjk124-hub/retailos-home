import { test, expect } from '@playwright/test';
import { parseSeasonalCatalogRows } from '../../src/features/seasonal/data/seasonalCatalogCache';
import { toHamperProducts } from '../../src/features/seasonal/hamper/hamperPricing';

async function resetHamperDatabase(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase('retailos-hamper-feature');
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('Could not reset Hamper feature database.'));
    request.onblocked = () => reject(new Error('Hamper feature database reset was blocked.'));
  }));
}

async function resetSeasonalDatabase(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase('retailos-seasonal-derived-cache');
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('Could not reset Seasonal derived cache.'));
    request.onblocked = () => reject(new Error('Seasonal derived cache reset was blocked.'));
  }));
}

test('HAM-01 keeps last-known-good catalog when an older snapshot is rejected', async ({ page }) => {
  await resetHamperDatabase(page);
  const result = await page.evaluate(async () => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const product = {
      source: 'KHO', goldcode: '000123', name: 'Sản phẩm kiểm thử', barcode: '0893123',
      stock: 8, imageUrl: null, displayPriceRaw: 'THƯỜNG: 10.000đ', searchText: 'san pham kiem thu',
      price: { valid: true, appliedPrice: 10000, regularPrice: null, promotionLabel: 'THƯỜNG', savingAmount: 0, savingPercent: 0 },
    };
    await local.commitHamperCatalogCache({ releaseId: 'hamper-new', snapshotDate: '2026-12-12', publishedAt: '2026-12-12T10:02:00.000Z', products: [product] });
    let olderRejected = false;
    try {
      await local.commitHamperCatalogCache({ releaseId: 'hamper-old', snapshotDate: '2026-12-11', products: [{ ...product, name: 'Catalog cũ' }] });
    } catch {
      olderRejected = true;
    }
    let sameDayOlderRejected = false;
    try {
      await local.commitHamperCatalogCache({ releaseId: 'hamper-same-day-old', snapshotDate: '2026-12-12', publishedAt: '2026-12-12T10:01:00.000Z', products: [{ ...product, name: 'Release cũ cùng ngày' }] });
    } catch {
      sameDayOlderRejected = true;
    }
    const active = await local.getHamperCatalogCache();
    return {
      olderRejected,
      sameDayOlderRejected,
      releaseId: active?.releaseId,
      snapshotDate: active?.snapshotDate,
      name: active?.products[0]?.name,
      leadingZeroGoldcode: active?.products[0]?.goldcode,
    };
  });
  expect(result).toEqual({
    olderRejected: true,
    sameDayOlderRejected: true,
    releaseId: 'hamper-new',
    snapshotDate: '2026-12-12',
    name: 'Sản phẩm kiểm thử',
    leadingZeroGoldcode: '000123',
  });
});

test('HAM-02 persists employee drafts across reload and isolates them by authenticated user', async ({ page }) => {
  await resetHamperDatabase(page);
  const userA = 'employee-user-a';
  const userB = 'employee-user-b';
  const result = await page.evaluate(async ({ userA, userB }) => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    await local.saveHamperWorkingState({
      userId: userA,
      selectedHamper: null,
      hamperName: 'Hamper bản nháp',
      draftItems: [{
        lineId: 'gold-bar:000123:0893123',
        goldcode: '000123',
        barcode: '0893123',
        catalogRowId: 'gold-bar:000123:0893123',
        catalogIdentityMode: 'goldcode-barcode',
        quantity: 2,
        priceBaseline: {
          appliedPrice: 10000,
          regularPrice: 12000,
          promotionLabel: 'SPOT',
          displayPriceRaw: 'SPOT: 10.000đ\\nTHƯỜNG: 12.000đ',
          releaseId: 'price-release-a',
          snapshotDate: '2026-12-12',
        },
      }],
    });
    await local.saveHamperWorkingState({
      userId: userB,
      selectedHamper: null,
      hamperName: 'Bản nháp nhân viên B',
      draftItems: [{ goldcode: '000456', quantity: 1 }],
    });
    const firstRead = await local.getHamperWorkingState(userA);
    await local.clearHamperWorkingState(userB);
    const secondRead = await local.getHamperWorkingState(userA);
    const otherUserRead = await local.getHamperWorkingState(userB);
    return {
      firstName: firstRead?.hamperName,
      firstQuantity: firstRead?.draftItems[0]?.quantity,
      schemaVersion: firstRead?.schemaVersion,
      baselinePrice: firstRead?.draftItems[0]?.priceBaseline?.appliedPrice,
      baselineRelease: firstRead?.draftItems[0]?.priceBaseline?.releaseId,
      lineId: firstRead?.draftItems[0]?.lineId,
      barcode: firstRead?.draftItems[0]?.barcode,
      identityMode: firstRead?.draftItems[0]?.catalogIdentityMode,
      stillPresentAfterOtherUserClear: secondRead?.hamperName,
      otherUserCleared: otherUserRead === undefined,
    };
  }, { userA, userB });
  await page.reload();
  const afterReload = await page.evaluate(async (userId) => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const state = await local.getHamperWorkingState(userId);
    return { name: state?.hamperName, goldcode: state?.draftItems[0]?.goldcode, lineId: state?.draftItems[0]?.lineId, barcode: state?.draftItems[0]?.barcode };
  }, userA);
  expect(result).toEqual({
    firstName: 'Hamper bản nháp',
    firstQuantity: 2,
    schemaVersion: 1,
    baselinePrice: 10000,
    baselineRelease: 'price-release-a',
    lineId: 'gold-bar:000123:0893123',
    barcode: '0893123',
    identityMode: 'goldcode-barcode',
    stillPresentAfterOtherUserClear: 'Hamper bản nháp',
    otherUserCleared: true,
  });
  expect(afterReload).toEqual({ name: 'Hamper bản nháp', goldcode: '000123', lineId: 'gold-bar:000123:0893123', barcode: '0893123' });
});

test('HAM-03 captures and compares the first local price baseline for a new draft line', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const pricing: any = await import('/src/features/seasonal/hamper/hamperPricing.ts');
    const product = {
      source: 'KHO',
      goldcode: '000123',
      name: 'Sản phẩm thử nghiệm',
      barcode: '0893123',
      stock: 8,
      imageUrl: null,
      displayPriceRaw: 'SPOT: 10.000đ\\nTHƯỜNG: 12.000đ',
      searchText: 'san pham thu nghiem',
      price: {
        valid: true,
        appliedPrice: 10000,
        regularPrice: 12000,
        promotionLabel: 'SPOT',
        savingAmount: 2000,
        savingPercent: 16.7,
      },
    };
    const baseline = pricing.captureHamperPriceBaseline(product, 'release-a', '2026-12-12');
    const unchanged = pricing.hasHamperPriceChanged(baseline, product);
    const changed = pricing.hasHamperPriceChanged(baseline, {
      ...product,
      displayPriceRaw: 'SPOT: 11.000đ\\nTHƯỜNG: 12.000đ',
      price: { ...product.price, appliedPrice: 11000, savingAmount: 1000, savingPercent: 8.3 },
    });
    return { appliedPrice: baseline.appliedPrice, releaseId: baseline.releaseId, unchanged, changed };
  });
  expect(result).toEqual({ appliedPrice: 10000, releaseId: 'release-a', unchanged: false, changed: true });
});

test('HAM-01 catalog cache and HAM-02 working state have independent lifecycles', async ({ page }) => {
  await resetHamperDatabase(page);
  const result = await page.evaluate(async () => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const product = {
      source: 'KHO', goldcode: '000789', name: 'Catalog giữ lại', barcode: '000789',
      stock: 3, imageUrl: null, displayPriceRaw: 'CLEAR: 5.000đ', searchText: 'catalog giu lai',
      price: { valid: true, appliedPrice: 5000, regularPrice: null, promotionLabel: 'CLEAR', savingAmount: 0, savingPercent: 0 },
    };
    await local.commitHamperCatalogCache({ releaseId: 'catalog-release', snapshotDate: '2026-12-12', products: [product] });
    await local.saveHamperWorkingState({
      userId: 'employee-user',
      selectedHamper: null,
      hamperName: '',
      draftItems: [{ goldcode: '000789', quantity: 1 }],
    });
    await local.clearHamperWorkingState('employee-user');
    const catalog = await local.getHamperCatalogCache();
    const draft = await local.getHamperWorkingState('employee-user');
    return { catalogRelease: catalog?.releaseId, catalogProduct: catalog?.products[0]?.goldcode, draftCleared: draft === undefined };
  });
  expect(result).toEqual({ catalogRelease: 'catalog-release', catalogProduct: '000789', draftCleared: true });
});


test('HAM-04 caches finalized shared Hampers locally and applies only newer revisions', async ({ page }) => {
  await resetHamperDatabase(page);
  const result = await page.evaluate(async () => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const scopeId = 'app';
    const createdAt = '2026-12-12T09:00:00.000Z';
    const firstSummary = {
      id: 'hamper-1', name: 'Bộ quà gia đình', revision: 1, status: 'active',
      created_at: createdAt, updated_at: createdAt, itemCount: 1,
    };
    const firstDetail = {
      id: 'hamper-1', name: 'Bộ quà gia đình', revision: 1, status: 'active',
      created_at: createdAt, updated_at: createdAt,
      items: [{
        id: 'item-1', hamper_id: 'hamper-1', goldcode: '000123', barcode: '0893123',
        product_name: 'Sản phẩm kiểm thử', image_url: null, quantity: 2, applied_price: 10000,
        regular_price: 12000, promotion_label: 'SPOT', raw_display_price: 'SPOT: 10.000đ\\nTHƯỜNG: 12.000đ',
        snapshot_release_id: 'release-a', snapshot_date: '2026-12-12',
      }],
    };
    const cursor = Date.now() - 5000;
    await local.commitHamperSharedIndex({ scopeId, entries: [firstSummary], lastEventAt: cursor });
    await local.commitHamperSharedDetail(scopeId, firstDetail);
    await local.upsertHamperSharedSummary(scopeId, {
      ...firstSummary, name: 'Bộ quà gia đình mới', revision: 2, updated_at: '2026-12-12T09:10:00.000Z',
    });
    await local.upsertHamperSharedSummary(scopeId, firstSummary);
    const afterReplay = await local.getHamperSharedIndex(scopeId);
    const replayCursorUnchanged = afterReplay?.lastEventAt === cursor;
    await local.upsertHamperSharedSummary(scopeId, {
      ...firstSummary, name: 'Bộ quà gia đình mới', revision: 2, updated_at: '2026-12-12T09:10:00.000Z',
    }, cursor + 1000);
    const afterNewerAndStale = await local.getHamperSharedIndex(scopeId);
    const liveCursorAdvanced = (afterNewerAndStale?.lastEventAt ?? 0) >= cursor + 1000;
    // App-scoped cache is shared by employees; assert this before the archive removes the entry.
    const appScopedIndex = await local.getHamperSharedIndex(scopeId);
    const cachedOldDetail = await local.getHamperSharedDetail(scopeId, 'hamper-1');
    await local.commitHamperSharedDetail(scopeId, {
      ...firstDetail, name: 'Bộ quà gia đình mới', revision: 2, updated_at: '2026-12-12T09:10:00.000Z',
    });
    await local.upsertHamperSharedSummary(scopeId, {
      ...firstSummary, name: 'Bộ quà gia đình mới', revision: 3, status: 'archived',
      updated_at: '2026-12-12T09:20:00.000Z',
    }, cursor + 3000);
    const archivedIndex = await local.getHamperSharedIndex(scopeId);
    const archivedDetail = await local.getHamperSharedDetail(scopeId, 'hamper-1');
    return {
      cachedName: afterNewerAndStale?.entries[0]?.name,
      cachedRevision: afterNewerAndStale?.entries[0]?.revision,
      replayCursorUnchanged,
      liveCursorAdvanced,
      detailRevisionBeforeRefresh: cachedOldDetail?.revision,
      archivedCount: archivedIndex?.entries.length,
      archivedDetailRemoved: archivedDetail === undefined,
      sharedWithinApp: Boolean(appScopedIndex && appScopedIndex.entries.some((entry: any) => entry.id === 'hamper-1')),
      cursorAdvanced: (archivedIndex?.lastEventAt ?? 0) >= cursor + 3000,
    };
  });
  expect(result).toEqual({
    cachedName: 'Bộ quà gia đình mới',
    cachedRevision: 2,
    replayCursorUnchanged: true,
    liveCursorAdvanced: true,
    detailRevisionBeforeRefresh: 1,
    archivedCount: 0,
    archivedDetailRemoved: true,
    sharedWithinApp: true,
    cursorAdvanced: true,
  });
});


test('HAM-05 migrates legacy employee-keyed shared cache into the App cache without losing last-known-good data', async ({ page }) => {
  await resetHamperDatabase(page);
  const result = await page.evaluate(async () => {
    const request = indexedDB.open('retailos-hamper-feature', 2);
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('shared-cache')) {
          request.result.createObjectStore('shared-cache', { keyPath: 'key' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const createdAt = '2026-12-12T09:00:00.000Z';
    const summary = {
      id: 'hamper-legacy', name: 'Bộ quà đã có trên thiết bị', revision: 4, status: 'active',
      created_at: createdAt, updated_at: createdAt, itemCount: 1,
    };
    const detail = {
      id: 'hamper-legacy', name: summary.name, revision: 4, status: 'active',
      created_at: createdAt, updated_at: createdAt,
      items: [{
        id: 'item-legacy', hamper_id: 'hamper-legacy', goldcode: '000123', barcode: '0893123',
        product_name: 'Sản phẩm đã lưu', image_url: null, quantity: 2, applied_price: 10000,
        regular_price: 12000, promotion_label: 'SPOT', raw_display_price: 'SPOT: 10.000đ',
        snapshot_release_id: 'release-a', snapshot_date: '2026-12-12',
      }],
    };
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction('shared-cache', 'readwrite');
      const store = tx.objectStore('shared-cache');
      store.put({
        key: 'index:employee-old', userId: 'employee-old', schemaVersion: 1,
        entries: [summary], lastEventAt: 1797066000000, syncedAt: createdAt,
      });
      store.put({
        key: 'detail:employee-old:hamper-legacy', userId: 'employee-old',
        hamperId: 'hamper-legacy', schemaVersion: 1, revision: 4, value: detail, cachedAt: createdAt,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    database.close();

    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const migratedIndex = await local.getHamperSharedIndex('app');
    const migratedDetail = await local.getHamperSharedDetail('app', 'hamper-legacy');
    return {
      scopeId: migratedIndex?.scopeId,
      summaryRevision: migratedIndex?.entries[0]?.revision,
      detailRevision: migratedDetail?.revision,
    };
  });
  expect(result).toEqual({ scopeId: 'app', summaryRevision: 4, detailRevision: 4 });
});


test('HAM-06 commits a complete server snapshot into shared index and detail cache atomically', async ({ page }) => {
  await resetHamperDatabase(page);
  const result = await page.evaluate(async () => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const createdAt = '2026-12-12T11:00:00.000Z';
    const makeHamper = (id: string, revision: number) => ({
      id, name: 'Bộ quà ' + id, revision, status: 'active',
      created_at: createdAt, updated_at: createdAt,
      items: [{
        id: 'item-' + id, hamper_id: id, goldcode: '000123', barcode: '0893123',
        product_name: 'Sản phẩm ' + id, image_url: null, quantity: 2, applied_price: 10000,
        regular_price: 12000, promotion_label: null, raw_display_price: '10.000đ',
        snapshot_release_id: 'release-a', snapshot_date: '2026-12-12',
      }],
    });
    const hampers = [makeHamper('hamper-a', 3), makeHamper('hamper-b', 7)];
    await local.commitHamperSharedSnapshot({
      scopeId: 'app',
      hampers,
      lastEventAt: 1797073200000,
    });
    const index = await local.getHamperSharedIndex('app');
    const detailA = await local.getHamperSharedDetail('app', 'hamper-a');
    const detailB = await local.getHamperSharedDetail('app', 'hamper-b');
    return {
      scopeId: index?.scopeId,
      ids: index?.entries.map((entry: any) => entry.id).sort(),
      revisions: [detailA?.revision, detailB?.revision],
    };
  });
  expect(result).toEqual({
    scopeId: 'app',
    ids: ['hamper-a', 'hamper-b'],
    revisions: [3, 7],
  });
});


test('HAM-07 removes archived committed Hampers from the shared index and detail cache', async ({ page }) => {
  await resetHamperDatabase(page);
  const result = await page.evaluate(async () => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const createdAt = '2026-12-12T12:00:00.000Z';
    const detail = {
      id: 'hamper-archive', name: 'Bộ quà lưu trữ', revision: 5, status: 'active',
      created_at: createdAt, updated_at: createdAt,
      items: [{
        id: 'item-archive', hamper_id: 'hamper-archive', goldcode: '000123', barcode: '0893123',
        product_name: 'Sản phẩm lưu trữ', image_url: null, quantity: 1, applied_price: 10000,
        regular_price: null, promotion_label: null, raw_display_price: '10.000đ',
        snapshot_release_id: 'release-a', snapshot_date: '2026-12-12',
      }],
    };
    await local.commitHamperSharedDetail('app', detail);
    await local.upsertHamperSharedSummary('app', {
      id: detail.id, name: detail.name, revision: 6, status: 'archived',
      created_at: createdAt, updated_at: '2026-12-12T12:01:00.000Z', itemCount: 0,
    }, 1797076860000);
    const index = await local.getHamperSharedIndex('app');
    const cachedDetail = await local.getHamperSharedDetail('app', detail.id);
    return {
      listed: Boolean(index?.entries.some((entry: any) => entry.id === detail.id)),
      detailCached: Boolean(cachedDetail),
    };
  });
  expect(result).toEqual({ listed: false, detailCached: false });
});


test('HAM-08 preserves the previous employee draft when an IndexedDB write transaction aborts', async ({ page }) => {
  await resetHamperDatabase(page);
  const result = await page.evaluate(async () => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const original = {
      userId: 'employee-a',
      selectedHamper: null,
      hamperName: 'Bản nháp an toàn',
      draftItems: [{ goldcode: '000111', quantity: 2 }],
    };
    await local.saveHamperWorkingState(original);

    const originalPut = IDBObjectStore.prototype.put;
    let injectedFailure = false;
    IDBObjectStore.prototype.put = function (...args: any[]) {
      const request = originalPut.apply(this, args as [any, ...any[]]);
      if (!injectedFailure && this.name === 'working-state') {
        injectedFailure = true;
        const transaction = this.transaction;
        queueMicrotask(() => {
          try { transaction.abort(); } catch { /* The transaction may already have completed. */ }
        });
      }
      return request;
    };

    let rejected = false;
    try {
      await local.saveHamperWorkingState({
        ...original,
        hamperName: 'Bản nháp mới không được ghi đè',
        draftItems: [{ goldcode: '000222', quantity: 5 }],
      });
    } catch {
      rejected = true;
    } finally {
      IDBObjectStore.prototype.put = originalPut;
    }

    const restored = await local.getHamperWorkingState('employee-a');
    return {
      rejected,
      injectedFailure,
      hamperName: restored?.hamperName,
      goldcode: restored?.draftItems?.[0]?.goldcode,
      quantity: restored?.draftItems?.[0]?.quantity,
    };
  });
  expect(result).toEqual({
    rejected: true,
    injectedFailure: true,
    hamperName: 'Bản nháp an toàn',
    goldcode: '000111',
    quantity: 2,
  });
});

test('HAM-09 two tabs share the App cache and a stale tab cannot overwrite a newer committed revision', async ({ page, context }) => {
  await resetHamperDatabase(page);
  const secondTab = await context.newPage();
  await secondTab.goto('/');

  const seed = {
    id: 'hamper-two-tabs',
    name: 'Bộ quà phiên bản 1',
    revision: 1,
    status: 'active',
    created_at: '2026-12-12T13:00:00.000Z',
    updated_at: '2026-12-12T13:00:00.000Z',
    items: [{
      id: 'item-two-tabs',
      hamper_id: 'hamper-two-tabs',
      goldcode: '000123',
      barcode: '0893123',
      product_name: 'Sản phẩm kiểm thử',
      image_url: null,
      quantity: 1,
      applied_price: 10000,
      regular_price: null,
      promotion_label: null,
      raw_display_price: '10.000đ',
      snapshot_release_id: 'release-a',
      snapshot_date: '2026-12-12',
    }],
  };

  await page.evaluate(async (detail) => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    await local.commitHamperSharedDetail('app', detail);
  }, seed);

  const firstReadInSecondTab = await secondTab.evaluate(async () => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    return local.getHamperSharedDetail('app', 'hamper-two-tabs');
  });

  await page.evaluate(async (detail) => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    await local.commitHamperSharedDetail('app', {
      ...detail,
      name: 'Bộ quà phiên bản 2',
      revision: 2,
      updated_at: '2026-12-12T13:01:00.000Z',
    });
  }, seed);

  const staleWriteRejected = await secondTab.evaluate(async (detail) => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    try {
      await local.commitHamperSharedDetail('app', detail);
      return false;
    } catch {
      return true;
    }
  }, seed);

  const latestReadInSecondTab = await secondTab.evaluate(async () => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    return local.getHamperSharedDetail('app', 'hamper-two-tabs');
  });

  expect({
    firstRevision: firstReadInSecondTab?.revision,
    staleWriteRejected,
    latestRevision: latestReadInSecondTab?.revision,
    latestName: latestReadInSecondTab?.name,
  }).toEqual({
    firstRevision: 1,
    staleWriteRejected: true,
    latestRevision: 2,
    latestName: 'Bộ quà phiên bản 2',
  });

  await secondTab.close();
});


test('HAM-A preserves duplicate GOLDCODE source rows and rejects incomplete product identity', async () => {
  const header = ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'];
  const row = ['KHO', '000123', 'Sản phẩm A', '0893123', 5, 10000, '20261212', '', '', '', 'THƯỜNG: 10.000đ'];
  const duplicate = row.map((value, index) => index === 2 ? 'Sản phẩm B' : value);
  const parsedDuplicates = toHamperProducts(parseSeasonalCatalogRows([header, row, duplicate]));
  expect(parsedDuplicates).toHaveLength(2);
  expect(parsedDuplicates.map((product) => product.name)).toEqual(['Sản phẩm A', 'Sản phẩm B']);
  expect(parsedDuplicates.map((product) => product.goldcode)).toEqual(['000123', '000123']);
  expect(() => parseSeasonalCatalogRows([header, row, ['', '', 'Thiếu mã', '', 1, 0, '', '', '', '', '']]))
    .toThrow('thiếu GOLDCODE hoặc TÊN SẢN PHẨM');
  expect(toHamperProducts(parseSeasonalCatalogRows([header, row, Array(11).fill('')]))).toHaveLength(1);
});


test('HAM-A persists and restores an archive mutation journal across a page reload', async ({ page }) => {
  await resetHamperDatabase(page);
  await page.evaluate(async () => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const hamper = {
      id: 'hamper-archive-recovery',
      name: 'Bộ quà cần lưu trữ',
      revision: 4,
      status: 'active',
      created_at: '2026-12-12T12:00:00.000Z',
      updated_at: '2026-12-12T12:30:00.000Z',
      itemCount: 3,
    };
    await local.savePendingHamperArchive({
      userId: 'employee-archive',
      requestId: '7b6d2e81-4c7a-4b82-8e8d-7d13d3e2f110',
      hamper,
    });
  });
  await page.reload();
  const result = await page.evaluate(async () => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const restored = await local.getPendingHamperArchive('employee-archive');
    const otherEmployee = await local.getPendingHamperArchive('employee-other');
    await local.clearPendingHamperArchive('employee-archive');
    const cleared = await local.getPendingHamperArchive('employee-archive');
    return {
      requestId: restored?.requestId,
      hamperId: restored?.hamper?.id,
      revision: restored?.hamper?.revision,
      otherEmployeeIsolated: otherEmployee === undefined,
      cleared: cleared === undefined,
    };
  });
  expect(result).toEqual({
    requestId: '7b6d2e81-4c7a-4b82-8e8d-7d13d3e2f110',
    hamperId: 'hamper-archive-recovery',
    revision: 4,
    otherEmployeeIsolated: true,
    cleared: true,
  });
});


test('HAM-A preserves multiple saved rows with one GOLDCODE and rejects duplicate item IDs or mismatched ownership', async ({ page }) => {
  await resetHamperDatabase(page);
  const result = await page.evaluate(async () => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const createdAt = '2026-12-12T12:00:00.000Z';
    const item = (id: string, goldcode: string, barcode: string, hamperId = 'hamper-integrity') => ({
      id, hamper_id: hamperId, goldcode, barcode, product_name: 'Sản phẩm ' + id,
      image_url: null, quantity: 1, applied_price: 10000, regular_price: null,
      promotion_label: null, raw_display_price: 'THƯỜNG: 10.000đ',
      snapshot_release_id: 'release-a', snapshot_date: '2026-12-12',
    });
    const base = {
      id: 'hamper-integrity', name: 'Bộ quà kiểm tra', revision: 1, status: 'active',
      created_at: createdAt, updated_at: createdAt,
    };
    let duplicateGoldcodeAccepted = false;
    try {
      await local.commitHamperSharedDetail('app', {
        ...base,
        items: [
          item('item-1', '000123', '0893123'),
          item('item-2', '000123', '0893124'),
        ],
      });
      const saved = await local.getHamperSharedDetail('app', 'hamper-integrity');
      duplicateGoldcodeAccepted = saved?.items.length === 2
        && saved.items.every((entry: any) => entry.goldcode === '000123')
        && saved.items[0].id !== saved.items[1].id;
    } catch { duplicateGoldcodeAccepted = false; }

    const invalidOwnershipRejected = await (async () => {
      try {
        await local.commitHamperSharedDetail('app', {
          ...base,
          items: [item('item-3', '000123', '0893123', 'hamper-other')],
        });
        return false;
      } catch { return true; }
    })();

    const duplicateItemIdsRejected = await (async () => {
      try {
        await local.commitHamperSharedDetail('app', {
          ...base,
          items: [
            item('item-duplicate', '000123', '0893123'),
            item('item-duplicate', '000456', '0893456'),
          ],
        });
        return false;
      } catch { return true; }
    })();

    const duplicateIndexRejected = await (async () => {
      try {
        await local.commitHamperSharedIndex({
          scopeId: 'app',
          entries: [
            { id: 'hamper-duplicate', name: 'A', revision: 1, status: 'active', created_at: createdAt, updated_at: createdAt },
            { id: 'hamper-duplicate', name: 'B', revision: 2, status: 'active', created_at: createdAt, updated_at: createdAt },
          ],
          lastEventAt: Date.parse(createdAt),
        });
        return false;
      } catch { return true; }
    })();
    return { duplicateGoldcodeAccepted, invalidOwnershipRejected, duplicateItemIdsRejected, duplicateIndexRejected };
  });
  expect(result).toEqual({
    duplicateGoldcodeAccepted: true,
    invalidOwnershipRejected: true,
    duplicateItemIdsRejected: true,
    duplicateIndexRejected: true,
  });
});


test('HAM-A repairs malformed shared index and detail records from the authoritative full snapshot', async ({ page }) => {
  await resetHamperDatabase(page);
  const result = await page.evaluate(async () => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const createdAt = '2026-12-12T12:00:00.000Z';
    const snapshot = [{
      id: 'hamper-cache-repair',
      name: 'Bộ quà từ máy chủ',
      revision: 7,
      status: 'active',
      created_at: createdAt,
      updated_at: createdAt,
      items: [{
        id: 'item-cache-repair',
        hamper_id: 'hamper-cache-repair',
        goldcode: '000123',
        barcode: '0893123',
        product_name: 'Sản phẩm chuẩn',
        image_url: null,
        quantity: 2,
        applied_price: 10000,
        regular_price: null,
        promotion_label: null,
        raw_display_price: 'THƯỜNG: 10.000đ',
        snapshot_release_id: 'release-server',
        snapshot_date: '2026-12-12',
      }],
    }];
    await local.commitHamperSharedSnapshot({
      scopeId: 'app',
      hampers: snapshot,
      lastEventAt: Date.parse(createdAt),
    });
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('retailos-hamper-feature', 5);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction('shared-cache', 'readwrite');
      const store = transaction.objectStore('shared-cache');
      const indexRequest = store.get('index:app');
      const detailRequest = store.get('detail:app:hamper-cache-repair');
      indexRequest.onsuccess = () => store.put({ ...indexRequest.result, schemaVersion: 999 });
      detailRequest.onsuccess = () => store.put({ ...detailRequest.result, schemaVersion: 999 });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    db.close();
    let corruptReadRejected = false;
    try { await local.getHamperSharedIndex('app'); } catch { corruptReadRejected = true; }
    await local.commitHamperSharedSnapshot({
      scopeId: 'app',
      hampers: snapshot,
      lastEventAt: Date.parse(createdAt) + 1000,
    });
    const index = await local.getHamperSharedIndex('app');
    const detail = await local.getHamperSharedDetail('app', 'hamper-cache-repair');
    return {
      corruptReadRejected,
      revision: index?.entries?.[0]?.revision,
      detailName: detail?.name,
      detailRevision: detail?.revision,
    };
  });
  expect(result).toEqual({
    corruptReadRejected: true,
    revision: 7,
    detailName: 'Bộ quà từ máy chủ',
    detailRevision: 7,
  });
});


test('HAM-A restores the exact pending save request and payload after a page reload', async ({ page }) => {
  await resetHamperDatabase(page);
  await page.evaluate(async () => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const items = [{
      goldcode: '000123',
      barcode: '0893123',
      product_name: 'Sản phẩm kiểm thử A',
      image_url: null,
      quantity: 2,
      applied_price: 10000,
      regular_price: null,
      promotion_label: null,
      raw_display_price: 'THƯỜNG: 10.000đ',
      snapshot_release_id: 'release-a',
      snapshot_date: '2026-12-13',
    }, {
      goldcode: '000123',
      barcode: '0893124',
      product_name: 'Sản phẩm kiểm thử B',
      image_url: null,
      quantity: 1,
      applied_price: 12000,
      regular_price: null,
      promotion_label: null,
      raw_display_price: 'THƯỜNG: 12.000đ',
      snapshot_release_id: 'release-a',
      snapshot_date: '2026-12-13',
    }];
    const pendingMutation = {
      requestId: '8e7d2c10-72d2-4d9b-9d34-16a1a3c91c42',
      hamperId: null,
      expectedRevision: 0,
      name: 'Bộ quà cần khôi phục',
      items,
      fingerprint: JSON.stringify({
        hamperId: null,
        expectedRevision: 0,
        name: 'Bộ quà cần khôi phục',
        items,
      }),
    };
    await local.saveHamperWorkingState({
      userId: 'employee-recovery',
      selectedHamper: null,
      hamperName: 'Bộ quà cần khôi phục',
      draftItems: [{ goldcode: '000123', quantity: 2 }, { goldcode: '000123', quantity: 1 }],
      pendingMutation,
    });
  });
  await page.reload();
  const restored = await page.evaluate(async () => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    return local.getHamperWorkingState('employee-recovery');
  });
  expect(restored?.pendingMutation).toMatchObject({
    requestId: '8e7d2c10-72d2-4d9b-9d34-16a1a3c91c42',
    items: [{ goldcode: '000123', quantity: 2 }, { goldcode: '000123', quantity: 1 }],
  });
  expect(restored?.pendingMutation?.fingerprint).toBe(JSON.stringify({
    hamperId: null,
    expectedRevision: 0,
    name: 'Bộ quà cần khôi phục',
    items: restored?.pendingMutation?.items,
  }));
});


test('HAM-10 bootstraps from existing Shared Cache and reconciles same-release source commits idempotently', async ({ page }) => {
  await resetHamperDatabase(page);
  await resetSeasonalDatabase(page);
  const result = await page.evaluate(async () => {
    const cache: any = await import('/src/features/data/moduleDataService.ts');
    const sync: any = await import('/src/features/seasonal/hamper/hamperCatalogSync.ts');
    const seasonalSync: any = await import('/src/features/seasonal/data/seasonalCatalogSync.ts');
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const headers = ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'];
    const row = (name: string, stock: number) => ['KHO', '000123', name, '0893123', stock, 10000, '2099-01-01', '', '', '', 'THƯỜNG: 10.000đ'];
    const releaseId = 'hamper-same-release';
    const snapshotDate = '2099-01-01';
    const publishedAt = '2099-01-01T10:00:00.000Z';

    // Simulate a device that already has Shared Cache but has never built the Feature Cache.
    await cache.commitSharedSnapshotDatasets(releaseId, snapshotDate, [
      { datasetId: 'ton-gia', data: [headers, row('Sản phẩm ban đầu', 8)], schemaVersion: 'ton-gia-v1' },
    ], { emitEvent: false, publishedAt });
    const stopSeasonal = seasonalSync.startSeasonalCatalogSync();
    let stop: (() => void) | null = sync.startHamperCatalogSync();
    let stopSecond: (() => void) | null = null;
    const waitForCatalog = async (expectedName: string) => {
      for (let index = 0; index < 100; index += 1) {
        const catalog = await local.getHamperCatalogCache();
        if (catalog?.products[0]?.name === expectedName) return catalog;
        await new Promise((resolve) => window.setTimeout(resolve, 10));
      }
      throw new Error('Hamper Feature Cache did not converge to ' + expectedName);
    };

    try {
      const first = await waitForCatalog('Sản phẩm ban đầu');
      const firstFeatureCachedAt = first.cachedAt;
      const firstSourceCachedAt = first.sourceCachedAt;

      // A repeated startup with the same source identity must not rewrite the Feature Cache.
      stop?.();
      stop = null;
      stopSecond = sync.startHamperCatalogSync();
      await new Promise((resolve) => window.setTimeout(resolve, 50));
      const unchanged = await local.getHamperCatalogCache();

      // A source commit can change while retaining a release ID/date; cachedAt is
      // the durable local commit identity that must invalidate the derived cache.
      await cache.commitSharedSnapshotDatasets(releaseId, snapshotDate, [
        { datasetId: 'ton-gia', data: [headers, row('Sản phẩm cập nhật', 2)], schemaVersion: 'ton-gia-v1' },
      ], { publishedAt });
      const updated = await waitForCatalog('Sản phẩm cập nhật');
      return {
        firstReleaseId: first.releaseId,
        firstSourceCachedAtPresent: typeof firstSourceCachedAt === 'string',
        unchangedFeatureCacheWriteSkipped: unchanged.cachedAt === firstFeatureCachedAt,
        sourceCommitIdentityChanged: updated.sourceCachedAt !== firstSourceCachedAt,
        updatedName: updated.products[0].name,
        updatedStock: updated.products[0].stock,
        processorVersion: updated.processorVersion,
      };
    } finally {
      stop?.();
      stopSecond?.();
      stopSeasonal();
    }
  });
  expect(result).toEqual({
    firstReleaseId: 'hamper-same-release',
    firstSourceCachedAtPresent: true,
    unchangedFeatureCacheWriteSkipped: true,
    sourceCommitIdentityChanged: true,
    updatedName: 'Sản phẩm cập nhật',
    updatedStock: 2,
    processorVersion: 5,
  });
});

test('HAM-11 a failed source parse recovers through bounded retry without another source event', async ({ page }) => {
  await resetHamperDatabase(page);
  await resetSeasonalDatabase(page);
  const result = await page.evaluate(async () => {
    const cache: any = await import('/src/features/data/moduleDataService.ts');
    const sync: any = await import('/src/features/seasonal/hamper/hamperCatalogSync.ts');
    const seasonalSync: any = await import('/src/features/seasonal/data/seasonalCatalogSync.ts');
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const headers = ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'];
    const valid = [headers, ['KHO', '000456', 'Sản phẩm phục hồi', '0893456', 5, 10000, '2099-01-02', '', '', '', 'THƯỜNG: 10.000đ']];
    await cache.commitSharedSnapshotDatasets('hamper-invalid', '2099-01-01', [
      { datasetId: 'ton-gia', data: [['WRONG HEADER'], ['invalid']] },
    ], { emitEvent: false });
    const originalWarn = console.warn;
    let observedFailure = false;
    console.warn = (...args: unknown[]) => {
      observedFailure = true;
      originalWarn(...args);
    };
    const stopSeasonal = seasonalSync.startSeasonalCatalogSync();
    const stop = sync.startHamperCatalogSync();
    try {
      for (let index = 0; index < 100 && !observedFailure; index += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 10));
      }
      await cache.commitSharedSnapshotDatasets('hamper-valid', '2099-01-02', [
        { datasetId: 'ton-gia', data: valid },
      ], { emitEvent: false });
      let catalog: any;
      for (let index = 0; index < 250; index += 1) {
        catalog = await local.getHamperCatalogCache();
        if (catalog?.releaseId === 'hamper-valid') break;
        await new Promise((resolve) => window.setTimeout(resolve, 10));
      }
      return { observedFailure, recoveredReleaseId: catalog?.releaseId, recoveredName: catalog?.products[0]?.name };
    } finally {
      stop();
      stopSeasonal();
      console.warn = originalWarn;
    }
  });
  expect(result).toEqual({
    observedFailure: true,
    recoveredReleaseId: 'hamper-valid',
    recoveredName: 'Sản phẩm phục hồi',
  });
});


test('HAM-12 a first Snapshot commit initializes the catalog after an empty local install', async ({ page }) => {
  await resetHamperDatabase(page);
  await resetSeasonalDatabase(page);
  const result = await page.evaluate(async () => {
    const cache: any = await import('/src/features/data/moduleDataService.ts');
    const sync: any = await import('/src/features/seasonal/hamper/hamperCatalogSync.ts');
    const seasonalSync: any = await import('/src/features/seasonal/data/seasonalCatalogSync.ts');
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const before = await cache.getCachedSnapshotDatasets(['ton-gia']);
    const stopSeasonal = seasonalSync.startSeasonalCatalogSync();
    const stop = sync.startHamperCatalogSync();
    try {
      const headers = ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'];
      await cache.commitSharedSnapshotDatasets('first-install-release', '2099-01-03', [
        { datasetId: 'ton-gia', data: [headers, ['KHO', '000999', 'Sản phẩm đầu tiên', '0893999', 4, 9000, '2099-01-03', '', '', '', 'THƯỜNG: 9.000đ']] },
      ]);
      let catalog: any;
      for (let index = 0; index < 100; index += 1) {
        catalog = await local.getHamperCatalogCache();
        if (catalog?.releaseId === 'first-install-release') break;
        await new Promise((resolve) => window.setTimeout(resolve, 10));
      }
      return {
        sourceInitiallyAbsent: before.length === 0,
        initializedReleaseId: catalog?.releaseId,
        initializedProduct: catalog?.products[0]?.name,
      };
    } finally {
      stop();
      stopSeasonal();
    }
  });
  expect(result).toEqual({
    sourceInitiallyAbsent: true,
    initializedReleaseId: 'first-install-release',
    initializedProduct: 'Sản phẩm đầu tiên',
  });
});


test('HAM-14 recovers an eventless Shared Cache replacement on explicit feature-entry reconciliation without polling', async ({ page }) => {
  await resetHamperDatabase(page);
  await resetSeasonalDatabase(page);
  const result = await page.evaluate(async () => {
    const cache: any = await import('/src/features/data/moduleDataService.ts');
    const consumer: any = await import('/src/features/data/sharedDatasetConsumer.ts');
    const seasonalSync: any = await import('/src/features/seasonal/data/seasonalCatalogSync.ts');
    const hamperSync: any = await import('/src/features/seasonal/hamper/hamperCatalogSync.ts');
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const headers = ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'];
    const row = (name: string, stock: number) => ['KHO', '009876', name, '08939876', stock, 12000, '2099-01-06', '', '', '', 'THƯỜNG: 12.000đ'];
    await cache.commitSharedSnapshotDatasets('same-release-no-event', '2099-01-06', [
      { datasetId: 'ton-gia', data: [headers, row('Nguồn A', 9)], schemaVersion: 'ton-gia-v1' },
    ], { emitEvent: false });
    const stopSeasonal = seasonalSync.startSeasonalCatalogSync();
    const stopHamper = hamperSync.startHamperCatalogSync();
    const waitFor = async (name: string) => {
      for (let index = 0; index < 150; index += 1) {
        const catalog = await local.getHamperCatalogCache();
        if (catalog?.products[0]?.name === name) return catalog;
        await new Promise((resolve) => window.setTimeout(resolve, 10));
      }
      throw new Error('Hamper did not reconcile source: ' + name);
    };
    try {
      const first = await waitFor('Nguồn A');
      const firstCommitId = first.sourceCommitId;
      await cache.commitSharedSnapshotDatasets('same-release-no-event', '2099-01-06', [
        { datasetId: 'ton-gia', data: [headers, row('Nguồn B', 3)], schemaVersion: 'ton-gia-v1' },
      ], { emitEvent: false });
      await new Promise((resolve) => window.setTimeout(resolve, 100));
      const beforeRequest = await local.getHamperCatalogCache();
      consumer.requestSharedDatasetReconciliation(['ton-gia']);
      const second = await waitFor('Nguồn B');
      return {
        firstCommitIdPresent: typeof firstCommitId === 'string' && firstCommitId.length > 0,
        noPeriodicReconciliation: beforeRequest?.products[0]?.name === 'Nguồn A',
        commitIdentityChanged: second.sourceCommitId !== firstCommitId,
        releaseIdUnchanged: second.releaseId === 'same-release-no-event',
        stockUpdated: second.products[0].stock,
        productName: second.products[0].name,
      };
    } finally {
      stopHamper();
      stopSeasonal();
    }
  });
  expect(result).toEqual({
    firstCommitIdPresent: true,
    noPeriodicReconciliation: true,
    commitIdentityChanged: true,
    releaseIdUnchanged: true,
    stockUpdated: 3,
    productName: 'Nguồn B',
  });
});

test('HAM-13 sibling tabs refresh their active Hamper workspace after one Feature Cache commit', async ({ page, context }) => {
  await resetHamperDatabase(page);
  await resetSeasonalDatabase(page);
  const secondTab = await context.newPage();
  await secondTab.goto('/');
  await page.goto('/');

  const start = async (target: import('@playwright/test').Page) => target.evaluate(async () => {
    const data: any = await import('/src/features/data/moduleDataService.ts');
    const sync: any = await import('/src/features/seasonal/hamper/hamperCatalogSync.ts');
    const seasonalSync: any = await import('/src/features/seasonal/data/seasonalCatalogSync.ts');
    const bridge = data.startSharedDatasetEventBridge();
    const stopSeasonal = seasonalSync.startSeasonalCatalogSync();
    const stop = sync.startHamperCatalogSync();
    let workspaceUpdates = 0;
    window.addEventListener(sync.HAMPER_CATALOG_CACHE_UPDATED_EVENT, () => { workspaceUpdates += 1; });
    (window as any).__hamperConsumerCleanup = () => { stop(); stopSeasonal(); bridge(); };
    (window as any).__hamperWorkspaceUpdates = () => workspaceUpdates;
  });
  await start(page);
  await start(secondTab);

  await page.evaluate(async () => {
    const cache: any = await import('/src/features/data/moduleDataService.ts');
    const headers = ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'];
    await cache.commitSharedSnapshotDatasets('hamper-two-tab-release', '2099-01-04', [
      { datasetId: 'ton-gia', data: [headers, ['KHO', '001234', 'Sản phẩm hai tab', '08931234', 6, 11000, '2099-01-04', '', '', '', 'THƯỜNG: 11.000đ']] },
    ]);
  });

  const secondTabState = await secondTab.evaluate(async () => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    for (let index = 0; index < 100; index += 1) {
      const catalog = await local.getHamperCatalogCache();
      const updates = (window as any).__hamperWorkspaceUpdates?.() ?? 0;
      if (catalog?.releaseId === 'hamper-two-tab-release' && updates > 0) {
        return { releaseId: catalog.releaseId, name: catalog.products[0]?.name, updates };
      }
      await new Promise((resolve) => window.setTimeout(resolve, 10));
    }
    return { releaseId: null, name: null, updates: (window as any).__hamperWorkspaceUpdates?.() ?? 0 };
  });

  await page.evaluate(() => (window as any).__hamperConsumerCleanup?.());
  await secondTab.evaluate(() => (window as any).__hamperConsumerCleanup?.());
  expect(secondTabState.releaseId).toBe('hamper-two-tab-release');
  expect(secondTabState.name).toBe('Sản phẩm hai tab');
  expect(secondTabState.updates).toBeGreaterThan(0);
});


test('SEASONAL-01 preserves duplicate rows and incrementally reconciles the shared derived cache', async ({ page }) => {
  await page.goto('/');
  await resetSeasonalDatabase(page);
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase('retailos-seasonal-derived-cache');
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('Could not reset Seasonal derived cache.'));
    request.onblocked = () => reject(new Error('Seasonal derived cache reset was blocked.'));
  }));
  const result = await page.evaluate(async () => {
    const seasonal: any = await import('/src/features/seasonal/data/seasonalCatalogCache.ts');
    const headers = ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'];
    const rowA = ['KHO', '000123', 'Sản phẩm A', '111', 5, 10000, '2026-12-13', '', '', '', 'THƯỜNG: 10.000đ'];
    const rowB = ['QUẦY', '000123', 'Sản phẩm B', '222', 3, 12000, '2026-12-13', '', '', '', 'THƯỜNG: 12.000đ'];
    const rowC = ['KHO', '000456', 'Sản phẩm C', '333', 7, 15000, '2026-12-13', '', '', '', 'THƯỜNG: 15.000đ'];
    const source = (data: unknown[][], commitId: string, cachedAt: string, snapshotDate = '2026-12-13') => ({
      moduleId: 'dataset:ton-gia',
      datasetId: 'ton-gia',
      releaseId: 'release-13',
      snapshotDate,
      publishedAt: '2026-12-13T01:00:00.000Z',
      cachedAt,
      commitId,
      schemaVersion: '1',
      data,
    });
    const firstSource = source([headers, rowA, rowB, rowC], 'commit-a', '2026-12-13T01:01:00.000Z');
    const firstRows = seasonal.parseSeasonalCatalogRows(firstSource.data);
    const ambiguousRows = seasonal.parseSeasonalCatalogRows([headers, rowA, [...rowA]]);
    const nullRow = ['KHO', '000999', 'Sản phẩm Null', null, null, null, null, null, null, null, null];
    const parsedNullRow = seasonal.parseSeasonalCatalogRows([headers, nullRow]);
    const firstCommit = await seasonal.commitSeasonalCatalogCache({ source: firstSource, products: firstRows });
    const firstSnapshot = await seasonal.getSeasonalCatalogSnapshot();

    const changedA = [...rowA];
    changedA[4] = 4;
    const rowD = ['KHO', '000789', 'Sản phẩm D', '444', 2, 20000, '2026-12-13', '', '', '', 'THƯỜNG: 20.000đ'];
    const secondSource = source([headers, changedA, Array(11).fill(''), rowC, rowD], 'commit-b', '2026-12-13T01:02:00.000Z');
    const secondRows = seasonal.parseSeasonalCatalogRows(secondSource.data);
    const secondCommit = await seasonal.commitSeasonalCatalogCache({ source: secondSource, products: secondRows });
    const secondSnapshot = await seasonal.getSeasonalCatalogSnapshot();
    const repeated = await seasonal.commitSeasonalCatalogCache({ source: secondSource, products: secondRows });
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('retailos-seasonal-derived-cache');
      open.onerror = () => reject(open.error ?? new Error('Could not open Seasonal cache for corruption fixture.'));
      open.onsuccess = () => {
        const database = open.result;
        const transaction = database.transaction('product-rows', 'readwrite');
        const store = transaction.objectStore('product-rows');
        const request = store.index('datasetId').getAll('ton-gia');
        request.onsuccess = () => {
          const first = request.result[0];
          first.stock = 999;
          store.put(first);
        };
        transaction.oncomplete = () => { database.close(); resolve(); };
        transaction.onerror = () => { database.close(); reject(transaction.error ?? new Error('Could not mutate cache fixture.')); };
      };
    });
    let corruptedReadRejected = false;
    try {
      await seasonal.getSeasonalCatalogSnapshot();
    } catch {
      corruptedReadRejected = true;
    }
    const repaired = await seasonal.commitSeasonalCatalogCache({ source: secondSource, products: secondRows });
    const afterRepair = await seasonal.getSeasonalCatalogSnapshot();

    let olderRejected = false;
    try {
      const olderSource = source([headers, rowA], 'commit-old', '2026-12-12T01:00:00.000Z', '2026-12-12');
      await seasonal.commitSeasonalCatalogCache({ source: olderSource, products: seasonal.parseSeasonalCatalogRows(olderSource.data) });
    } catch {
      olderRejected = true;
    }
    const afterOlder = await seasonal.getSeasonalCatalogSnapshot();
    return {
      firstRows: firstSnapshot?.products.length,
      ambiguousPairRows: ambiguousRows.length,
      ambiguousPairFlags: ambiguousRows.every((row: any) => row.identityAmbiguous),
      ambiguousPairRowIdsDistinct: new Set(ambiguousRows.map((row: any) => row.rowId)).size === 2,
      nullStock: parsedNullRow[0]?.stock,
      nullBarcodePreserved: parsedNullRow[0]?.sourceColumns[3] === null,
      sourceColumnsCount: firstSnapshot?.products[0]?.sourceColumns.length,
      duplicateGoldcodeRows: firstSnapshot?.products.filter((row: any) => row.goldcode === '000123').length,
      firstAdded: firstCommit.meta.addedRows,
      second: {
        added: secondCommit.meta.addedRows,
        updated: secondCommit.meta.updatedRows,
        removed: secondCommit.meta.removedRows,
        unchanged: secondCommit.meta.unchangedRows,
        total: secondSnapshot?.products.length,
        changedStock: secondSnapshot?.products.find((row: any) => row.goldcode === '000123')?.stock,
      },
      sameIdentitySkipped: repeated.committed === false,
      corruptedReadRejected,
      repairCommitted: repaired.committed,
      repairedStock: afterRepair?.products[0]?.stock,
      olderRejected,
      retainedCommit: afterOlder?.meta.sourceCommitId,
    };
  });
  expect(result).toEqual({
    firstRows: 3,
    ambiguousPairRows: 2,
    ambiguousPairFlags: true,
    ambiguousPairRowIdsDistinct: true,
    nullStock: null,
    nullBarcodePreserved: true,
    sourceColumnsCount: 11,
    duplicateGoldcodeRows: 2,
    firstAdded: 3,
    second: { added: 2, updated: 0, removed: 2, unchanged: 1, total: 3, changedStock: 4 },
    sameIdentitySkipped: true,
    corruptedReadRejected: true,
    repairCommitted: true,
    repairedStock: 4,
    olderRejected: true,
    retainedCommit: 'commit-b',
  });
});

test('HAM-15 applies only changed snapshot rows and classifies duplicate-barcode changes as unknown', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const seasonal: any = await import('/src/features/seasonal/data/seasonalCatalogCache.ts');
    const pricing: any = await import('/src/features/seasonal/hamper/hamperPricing.ts');
    const diff: any = await import('/src/features/seasonal/hamper/hamperSnapshotDiff.ts');
    const headers = ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'];
    const row = (goldcode: string, name: string, barcode: string, stock: number, price: number, info = '', regularPrice = price) =>
      ['KHO', goldcode, name, barcode, stock, regularPrice, '2026-12-13', info, '', '', 'THƯỜNG: ' + price.toLocaleString('en-US') + 'đ'];
    const previousRows = seasonal.parseSeasonalCatalogRows([
      headers,
      row('000001', 'Sản phẩm A', '111', 10, 10000),
      row('000002', 'Sản phẩm B', '222', 20, 20000),
      row('000003', 'Sản phẩm C1', '333', 30, 30000),
      row('000003', 'Sản phẩm C2', '444', 40, 40000),
      row('000005', 'Sản phẩm E', '555', 50, 50000),
      row('000007', 'Sản phẩm G cũ', '777', 70, 70000),
      row('000012', 'Sản phẩm H', '888', 80, 80000),
    ]);
    const previousProducts = pricing.toHamperProducts(previousRows);
    const previousB = previousProducts.find((product: any) => product.goldcode === '000002');
    const nextRows = seasonal.parseSeasonalCatalogRows([
      headers,
      row('000001', 'Sản phẩm A', '111', 10, 11000, 'Thông tin A mới'),
      row('000003', 'Sản phẩm C1', '333', 31, 30000),
      row('000003', 'Sản phẩm C2 mới', '666', 40, 40000),
      row('000006', 'Sản phẩm F mới', '6666', 60, 60000),
      row('000007', 'Sản phẩm G cũ', '777', 70, 70000, 'Thông tin cập nhật'),
      row('000002', 'Sản phẩm B', '222', 20, 20000),
      row('000012', 'Sản phẩm H', '888', 80, 80000, '', 81000),
    ]);
    const result = diff.reconcileHamperSnapshot(previousProducts, nextRows);
    const bAfter = result.products.find((product: any) => product.goldcode === '000002');
    const duplicateChanges = result.changes.filter((change: any) => change.goldcode === '000003');
    return {
      summary: result.summary,
      reusedUnchangedProjection: bAfter?.price === previousB?.price && bAfter?.searchText === previousB?.searchText && bAfter?.name === previousB?.name,
      movedRowPositionUpdated: bAfter?.sourceRowNumber === 7,
      duplicateKinds: duplicateChanges.filter((change: any) => change.kind === 'unknown').map((change: any) => change.kind + ':' + change.side).sort(),
      duplicateStablePairMatched: duplicateChanges.some((change: any) => change.kind === 'updated' && change.barcode === '333'),
      duplicateBarcodeReplacementIsNotNewOrRemoved: !duplicateChanges.some((change: any) => change.kind === 'added' || change.kind === 'removed'),
      currentDuplicateRowRemainsSelectableByItsUniqueCurrentPair: result.products.some((product: any) =>
        product.goldcode === '000003' && product.barcode === '666' && product.catalogIdentityAmbiguous === false),
    };
  });

  expect(result.summary).toEqual({
    totalRows: 7,
    unchangedRows: 1,
    updatedRows: 4,
    priceChangedRows: 2,
    stockChangedRows: 1,
    productInfoChangedRows: 2,
    identityChangedRows: 0,
    sourceMetadataChangedRows: 2,
    processorRebuildRows: 0,
    orderOnlyRows: 1,
    addedRows: 1,
    removedRows: 1,
    unknownPreviousRows: 1,
    unknownCurrentRows: 1,
    processedRows: 6,
  });
  expect(result.reusedUnchangedProjection).toBe(true);
  expect(result.movedRowPositionUpdated).toBe(true);
  expect(result.duplicateKinds).toEqual(['unknown:current', 'unknown:previous']);
  expect(result.duplicateStablePairMatched).toBe(true);
  expect(result.duplicateBarcodeReplacementIsNotNewOrRemoved).toBe(true);
  expect(result.currentDuplicateRowRemainsSelectableByItsUniqueCurrentPair).toBe(true);
});

test('HAM-16 matches GOLDCODE multiplicity transitions only by safe exact identity', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const seasonal: any = await import('/src/features/seasonal/data/seasonalCatalogCache.ts');
    const pricing: any = await import('/src/features/seasonal/hamper/hamperPricing.ts');
    const diff: any = await import('/src/features/seasonal/hamper/hamperSnapshotDiff.ts');
    const headers = ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'];
    const row = (goldcode: string, barcode: string) =>
      ['KHO', goldcode, 'Sản phẩm ' + goldcode, barcode, 1, 10000, '2026-12-13', '', '', '', 'THƯỜNG: 10.000đ'];
    const previousRows = seasonal.parseSeasonalCatalogRows([
      headers,
      row('000008', '888'),
      row('000009', '999'),
      row('000010', '101'),
      row('000010', '202'),
      row('000011', '111'),
    ]);
    const nextRows = seasonal.parseSeasonalCatalogRows([
      headers,
      row('000008', '888'),
      row('000008', '889'),
      row('000009', '111'),
      row('000009', '222'),
      row('000010', '101'),
      row('000011', '222'),
    ]);
    const result = diff.reconcileHamperSnapshot(pricing.toHamperProducts(previousRows), nextRows);
    return {
      summary: result.summary,
      unknown: result.changes.filter((change: any) => change.kind === 'unknown')
        .map((change: any) => change.side + ':' + change.goldcode + ':' + change.barcode).sort(),
      addedOrRemoved: result.changes.filter((change: any) => change.kind === 'added' || change.kind === 'removed').length,
    };
  });
  expect(result.summary.updatedRows).toBe(3);
  expect(result.summary.identityChangedRows).toBe(2);
  expect(result.summary.productInfoChangedRows).toBe(1);
  expect(result.summary.unknownPreviousRows).toBe(2);
  expect(result.summary.unknownCurrentRows).toBe(3);
  expect(result.summary.addedRows).toBe(0);
  expect(result.summary.removedRows).toBe(0);
  expect(result.addedOrRemoved).toBe(0);
  expect(result.unknown).toEqual([
    'current:000008:889',
    'current:000009:111',
    'current:000009:222',
    'previous:000009:999',
    'previous:000010:202',
  ]);
});

test('HAM-17 snapshot identity includes source commit, schema and both processor versions', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const diff: any = await import('/src/features/seasonal/hamper/hamperSnapshotDiff.ts');
    const incoming = {
      datasetId: 'ton-gia',
      releaseId: 'release-13',
      snapshotDate: '2026-12-13',
      sourceCachedAt: '2026-12-13T01:02:00.000Z',
      sourceCommitId: 'commit-b',
      sourceSchemaVersion: '1',
      schemaVersion: 1,
      processorVersion: 1,
    };
    const current = {
      releaseId: incoming.releaseId,
      snapshotDate: incoming.snapshotDate,
      sourceCachedAt: incoming.sourceCachedAt,
      sourceCommitId: incoming.sourceCommitId,
      sourceSchemaVersion: incoming.sourceSchemaVersion,
      sourceDatasetId: incoming.datasetId,
      sourceDerivedSchemaVersion: incoming.schemaVersion,
      sourceDerivedProcessorVersion: incoming.processorVersion,
      processorVersion: 5,
    };
    const changedFields = [
      { ...incoming, releaseId: 'release-14' },
      { ...incoming, snapshotDate: '2026-12-14' },
      { ...incoming, sourceCachedAt: '2026-12-13T01:03:00.000Z' },
      { ...incoming, sourceCommitId: 'commit-c' },
      { ...incoming, sourceSchemaVersion: '2' },
      { ...incoming, datasetId: 'another-dataset' },
      { ...incoming, schemaVersion: 2 },
      { ...incoming, processorVersion: 2 },
    ];
    return {
      same: diff.hasSameHamperSnapshotIdentity(current, incoming, 5),
      changedRejected: changedFields.every((identity: any) =>
        !diff.hasSameHamperSnapshotIdentity(current, identity, 5)),
      hamperProcessorVersionChangeRejected: !diff.hasSameHamperSnapshotIdentity(current, incoming, 6),
      missingLegacyIdentityRejected: !diff.hasSameHamperSnapshotIdentity({ releaseId: current.releaseId, snapshotDate: current.snapshotDate }, incoming, 5),
    };
  });
  expect(result).toEqual({
    same: true,
    changedRejected: true,
    hamperProcessorVersionChangeRejected: true,
    missingLegacyIdentityRejected: true,
  });
});

test('HAM-18 persists P6 source identity and row-diff summary with the committed catalog', async ({ page }) => {
  await page.goto('/');
  await resetHamperDatabase(page);
  const result = await page.evaluate(async () => {
    const seasonal: any = await import('/src/features/seasonal/data/seasonalCatalogCache.ts');
    const pricing: any = await import('/src/features/seasonal/hamper/hamperPricing.ts');
    const store: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const headers = ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'];
    const rows = seasonal.parseSeasonalCatalogRows([
      headers,
      ['KHO', '000123', 'Sản phẩm A', '111', 5, 10000, '2026-12-13', '', '', '', 'THƯỜNG: 10.000đ'],
    ]);
    const diffSummary = {
      totalRows: 1, unchangedRows: 0, updatedRows: 0, priceChangedRows: 0,
      stockChangedRows: 0, productInfoChangedRows: 0, identityChangedRows: 0,
      sourceMetadataChangedRows: 0, processorRebuildRows: 0, orderOnlyRows: 0, addedRows: 1,
      removedRows: 0, unknownPreviousRows: 0, unknownCurrentRows: 0, processedRows: 1,
    };
    await store.commitHamperCatalogCache({
      releaseId: 'release-13',
      snapshotDate: '2026-12-13',
      sourceCachedAt: '2026-12-13T01:02:00.000Z',
      sourceCommitId: 'commit-b',
      sourceSchemaVersion: '1',
      sourceDatasetId: 'ton-gia',
      sourceDerivedSchemaVersion: 1,
      sourceDerivedProcessorVersion: 1,
      diffSummary,
      products: pricing.toHamperProducts(rows),
    });
    const record = await store.getHamperCatalogCache();
    return {
      sourceDatasetId: record?.sourceDatasetId,
      sourceDerivedSchemaVersion: record?.sourceDerivedSchemaVersion,
      sourceDerivedProcessorVersion: record?.sourceDerivedProcessorVersion,
      sourceFingerprint: Boolean(record?.products[0]?.sourceFingerprint),
      sourceColumnsFingerprint: Boolean(record?.products[0]?.sourceColumnsFingerprint),
      sourceMetadataFingerprint: Boolean(record?.products[0]?.sourceMetadataFingerprint),
      sourceRegularPriceRaw: record?.products[0]?.sourceRegularPriceRaw,
      stockRaw: record?.products[0]?.stockRaw,
      diffSummary: record?.diffSummary,
    };
  });
  expect(result).toEqual({
    sourceDatasetId: 'ton-gia',
    sourceDerivedSchemaVersion: 1,
    sourceDerivedProcessorVersion: 1,
    sourceFingerprint: true,
    sourceColumnsFingerprint: true,
    sourceMetadataFingerprint: true,
    sourceRegularPriceRaw: '10000',
    stockRaw: '5',
    diffSummary: {
      totalRows: 1, unchangedRows: 0, updatedRows: 0, priceChangedRows: 0,
      stockChangedRows: 0, productInfoChangedRows: 0, identityChangedRows: 0,
      sourceMetadataChangedRows: 0, processorRebuildRows: 0, orderOnlyRows: 0, addedRows: 1,
      removedRows: 0, unknownPreviousRows: 0, unknownCurrentRows: 0, processedRows: 1,
    },
  });
});

test('HAM-19 reprojects unchanged rows when the Hamper processor version changes', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const seasonal: any = await import('/src/features/seasonal/data/seasonalCatalogCache.ts');
    const pricing: any = await import('/src/features/seasonal/hamper/hamperPricing.ts');
    const diff: any = await import('/src/features/seasonal/hamper/hamperSnapshotDiff.ts');
    const headers = ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'];
    const source = seasonal.parseSeasonalCatalogRows([
      headers,
      ['KHO', '000123', 'Sản phẩm A', '111', 5, 10000, '2026-12-13', '', '', '', 'THƯỜNG: 10.000đ'],
    ]);
    const previous = pricing.toHamperProducts(source);
    const result = diff.reconcileHamperSnapshot(previous, source, { forceReprocess: true });
    return {
      rebuilt: result.products[0] !== previous[0],
      summary: result.summary,
      changeFields: result.changes[0]?.fields,
    };
  });
  expect(result.rebuilt).toBe(true);
  expect(result.summary.processorRebuildRows).toBe(1);
  expect(result.summary.processedRows).toBe(1);
  expect(result.summary.updatedRows).toBe(1);
  expect(result.changeFields).toEqual(['processor']);
});

test('HAM-20 a new source commit with identical row fingerprints advances metadata without reprojecting rows', async ({ page }) => {
  await page.goto('/');
  const result = await page.evaluate(async () => {
    const seasonal: any = await import('/src/features/seasonal/data/seasonalCatalogCache.ts');
    const pricing: any = await import('/src/features/seasonal/hamper/hamperPricing.ts');
    const diff: any = await import('/src/features/seasonal/hamper/hamperSnapshotDiff.ts');
    const headers = ['NGUỒN', 'GOLDCODE', 'TÊN SẢN PHẨM', 'BARCODE', 'TỒN', 'GIÁ BÁN', 'NGÀY CẬP NHẬT', 'THÔNG TIN', 'ẢNH BARCODE', 'BANNER', 'GIÁ BÁN HIỂN THỊ'];
    const data = [headers, ['KHO', '000123', 'Sản phẩm A', '111', 5, 10000, '2026-12-13', '', '', '', 'THƯỜNG: 10.000đ']];
    const rows = seasonal.parseSeasonalCatalogRows(data);
    const previous = pricing.toHamperProducts(rows);
    const incoming = {
      datasetId: 'ton-gia', releaseId: 'release-13', snapshotDate: '2026-12-13',
      sourceCachedAt: '2026-12-13T01:03:00.000Z', sourceCommitId: 'commit-c',
      sourceSchemaVersion: '1', schemaVersion: 1, processorVersion: 1,
    };
    const current = {
      releaseId: 'release-13', snapshotDate: '2026-12-13',
      sourceCachedAt: '2026-12-13T01:02:00.000Z', sourceCommitId: 'commit-b',
      sourceSchemaVersion: '1', sourceDatasetId: 'ton-gia',
      sourceDerivedSchemaVersion: 1, sourceDerivedProcessorVersion: 1, processorVersion: 5,
    };
    const identityChanged = !diff.hasSameHamperSnapshotIdentity(current, incoming, 5);
    const result = diff.reconcileHamperSnapshot(previous, rows);
    return {
      identityChanged,
      reused: result.products[0] === previous[0],
      summary: result.summary,
    };
  });
  expect(result.identityChanged).toBe(true);
  expect(result.reused).toBe(true);
  expect(result.summary.unchangedRows).toBe(1);
  expect(result.summary.updatedRows).toBe(0);
  expect(result.summary.addedRows).toBe(0);
  expect(result.summary.removedRows).toBe(0);
  expect(result.summary.processedRows).toBe(0);
});
