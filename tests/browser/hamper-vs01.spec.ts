import { expect, test } from '@playwright/test';

const fixture = '/tests/fixtures/hamper-vs01.html';

test('HMP-RA-03D VS-01 preserves catalog context, creates local Working Sessions only on first mutation and isolates employee ownership', async ({ page, context }) => {
  await context.addInitScript(() => {
    const encode = (value: string) => btoa(value).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
    const ownerId = sessionStorage.getItem('hamper-test-owner') || 'employee-a';
    const now = Math.floor(Date.now() / 1000);
    const header = encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = encode(JSON.stringify({
      sub: ownerId,
      aud: 'authenticated',
      role: 'authenticated',
      email: ownerId + '@example.test',
      iat: now,
      exp: now + 3600,
    }));
    const authStorageKey = 'retailos.supabase.auth.v1';
    const existingSession = localStorage.getItem(authStorageKey);
    let existingUserId: string | undefined;
    try {
      existingUserId = existingSession ? JSON.parse(existingSession)?.user?.id : undefined;
    } catch {
      existingUserId = undefined;
    }
    // A second same-owner tab must not rewrite the shared auth storage and emit a
    // synthetic cross-tab SIGNED_IN event. Only account-switch setup changes it.
    if (existingUserId !== ownerId) {
      localStorage.setItem(authStorageKey, JSON.stringify({
      access_token: header + '.' + payload + '.fixture-signature',
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: now + 3600,
      refresh_token: 'fixture-refresh-token',
      user: {
        id: ownerId,
        aud: 'authenticated',
        role: 'authenticated',
        email: ownerId + '@example.test',
        app_metadata: { provider: 'email', providers: ['email'] },
        user_metadata: {},
        created_at: new Date().toISOString(),
      },
      }));
    }
  });

  const remoteMutations: string[] = [];
  context.on('request', (request) => {
    if (/\/rest\/v1\/|\/rpc\//.test(request.url()) &&
        ['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method())) {
      remoteMutations.push(request.method() + ' ' + request.url());
    }
  });

  await page.route('**/hamper-broken-image.png', (route) => route.fulfill({ status: 404, body: '' }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(fixture + '?reset=1');
  await expect(page.locator('#ready')).toHaveText('ready');
  await expect(page.getByRole('heading', { name: 'Danh mục sản phẩm' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.screenshot({ path: 'test-results/hamper-vs01-mobile-catalog.png', animations: 'disabled' });

  const presentationEvidence = await page.evaluate(() => {
    const collectRules = (rules: CSSRuleList): string[] => Array.from(rules).flatMap((rule) => {
      const nested = 'cssRules' in rule && rule.cssRules ? collectRules(rule.cssRules) : [];
      return [rule.cssText, ...nested];
    });
    const rules = Array.from(document.styleSheets).flatMap((sheet) => {
      try { return collectRules(sheet.cssRules); } catch { return []; }
    }).join('\\n');
    return {
      hasColorMixSupportRule: rules.includes('@supports (color: color-mix(in srgb, red 8%, white))'),
      hasMobileBreakpoint: rules.includes('@media (max-width: 760px)'),
      hasMotionKeyframes: rules.includes('@keyframes hamper-vs01-arrive'),
      hasLineWarningRule: rules.includes('.hamper-vs01__line-warning'),
      mobileWorkspaceDisplay: getComputedStyle(document.querySelector('.hamper-vs01__workspace')!).display,
    };
  });
  expect(presentationEvidence).toMatchObject({
    hasColorMixSupportRule: true,
    hasMobileBreakpoint: true,
    hasMotionKeyframes: true,
    hasLineWarningRule: true,
    mobileWorkspaceDisplay: 'block',
  });

  const listDrafts = async (ownerId: string) => page.evaluate(async (id) => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.listHamperWorkingDrafts(id);
  }, ownerId);

  expect(await listDrafts('employee-a')).toHaveLength(0);

  const search = page.getByPlaceholder('Tên sản phẩm, mã hàng hoặc mã vạch…');
  await expect(search).toHaveAttribute('aria-label', 'Tìm sản phẩm');
  await expect(search).toBeEnabled();
  await search.fill('Bơ lạt Anchor');
  const productTrigger = page.getByRole('button', { name: /Bơ lạt Anchor 200G/ }).first();
  await expect(productTrigger).toBeVisible();
  await productTrigger.click();

  const detail = page.getByRole('dialog', { name: 'Chi tiết sản phẩm' });
  await expect(detail).toBeVisible();
  await expect(detail.locator('.hamper-vs01__product-placeholder')).toBeVisible();
  await expect(detail.locator('img')).toHaveCount(0);
  await page.screenshot({ path: 'test-results/hamper-vs01-mobile-product-detail.png', animations: 'disabled' });
  await expect(page.getByRole('button', { name: 'Đóng chi tiết' })).toBeFocused();
  await page.getByRole('button', { name: 'Tăng số lượng' }).click();
  await expect(detail.getByText(/Số lượng dự kiến cao hơn tồn hiện tại/)).toBeVisible();
  expect(await listDrafts('employee-a')).toHaveLength(0);

  await page.keyboard.press('Escape');
  await expect(detail).toHaveCount(0);
  await expect(productTrigger).toBeFocused();
  await expect(search).toHaveValue('Bơ lạt Anchor');

  await productTrigger.click();
  await page.getByRole('button', { name: 'Tăng số lượng' }).click();
  await expect(page.getByRole('button', { name: 'Thêm vào bộ quà' })).toBeEnabled();
  await page.getByRole('button', { name: 'Thêm vào bộ quà' }).click();

  const destination = page.getByRole('dialog', { name: 'Thêm vào bộ quà nào?' });
  await expect(destination).toBeVisible();
  await page.screenshot({ path: 'test-results/hamper-vs01-mobile-add-destination.png', animations: 'disabled' });
  await page.keyboard.press('Escape');
  await expect(destination).toHaveCount(0);
  const addToGiftSet = page.getByRole('button', { name: 'Thêm vào bộ quà' });
  await expect(page.getByRole('button', { name: 'Đóng chi tiết' })).toBeFocused();
  expect(await listDrafts('employee-a')).toHaveLength(0);
  await addToGiftSet.click();
  await expect(destination).toBeVisible();
  await page.getByRole('button', { name: 'Tạo công việc mới' }).click();
  await page.getByLabel('Tên bộ quà', { exact: true }).fill('Bộ trưng bày thử nghiệm');

  await context.setOffline(true);
  await page.getByRole('button', { name: 'Xác nhận thêm' }).click();
  await expect(page.getByText(/Đã tạo công việc chưa xác nhận và thêm sản phẩm đầu tiên/)).toBeVisible();
  await page.screenshot({ path: 'test-results/hamper-vs01-mobile-working-session-inspector.png', animations: 'disabled' });
  await expect(page.locator('.hamper-vs01__draft-inspector').getByText(/Tồn hiện tại không còn đáp ứng số lượng trong một bộ/)).toBeVisible();
  await expect(page.locator('.hamper-vs01__destination-layer')).toHaveCount(0);
  await expect(page.locator('.hamper-vs01__mobile-detail')).toHaveCount(0);

  const displayDrafts = await listDrafts('employee-a');
  expect(displayDrafts).toHaveLength(1);
  expect(displayDrafts[0]).toMatchObject({
    ownerId: 'employee-a',
    localRevision: 0,
    baseCollectionId: null,
    collection: {
      collectionType: 'display',
      name: 'Bộ trưng bày thử nghiệm',
      giftSets: [{
        setQuantity: 1,
        lines: [{ goldcode: '000123', barcode: '8930001234567', quantityPerSet: 2 }],
      }],
    },
  });
  expect(displayDrafts[0].collection.giftSets[0].lines[0].priceBaseline).toMatchObject({
    appliedPrice: 103500,
    releaseId: 'vs01-fixture-release',
    snapshotDate: '2026-12-15',
  });

  await page.locator('.hamper-vs01__draft-inspector')
    .getByRole('button', { name: 'Đóng bảng công việc' }).click();
  await expect(productTrigger).toBeFocused();
  const duplicateProductTrigger = page.getByRole('button', { name: /Bơ lạt Anchor 200G - dòng khác/ }).first();
  await expect(duplicateProductTrigger).toBeVisible();
  await duplicateProductTrigger.click();
  await page.getByRole('button', { name: 'Thêm vào bộ quà' }).click();
  await expect(destination).toBeVisible();
  await expect(page.getByRole('button', { name: 'Công việc đang chuẩn bị' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Tạo công việc mới' })).toHaveAttribute('aria-pressed', 'false');
  const existingDisplayDraft = page.getByRole('button', { name: /Bộ trưng bày thử nghiệm/ });
  await expect(existingDisplayDraft).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Xác nhận thêm' }).click();
  await expect(page.getByText(/Đã thêm sản phẩm vào Bộ quà 01/)).toBeVisible();
  await expect(destination).toHaveCount(0);
  const displayAfterDuplicate = (await listDrafts('employee-a')).find((draft) => draft.collection.collectionType === 'display');
  const displayLines = displayAfterDuplicate?.collection.giftSets[0]?.lines ?? [];
  expect(displayAfterDuplicate?.localRevision).toBe(1);
  expect(displayLines.map((line) => ({ goldcode: line.goldcode, barcode: line.barcode, catalogRowId: line.catalogRowId }))).toEqual([
    { goldcode: '000123', barcode: '8930001234567', catalogRowId: 'fixture-row-anchor-200g' },
    { goldcode: '000123', barcode: '8930001234568', catalogRowId: 'fixture-row-anchor-200g-alt' },
  ]);

  await page.locator('.hamper-vs01__draft-inspector')
    .getByRole('button', { name: 'Đóng bảng công việc' }).click();
  await productTrigger.click();
  await page.getByRole('button', { name: 'Thêm vào bộ quà' }).click();
  await page.getByRole('button', { name: 'Tạo công việc mới' }).click();
  await page.getByRole('button', { name: 'Bộ khách hàng' }).click();
  await page.getByRole('button', { name: 'Xác nhận thêm' }).click();
  await expect(destination.getByRole('alert')).toBeVisible();
  await expect(destination.getByRole('alert')).toContainText('Vui lòng nhập tên bộ quà.');
  expect(await listDrafts('employee-a')).toHaveLength(1);
  await page.getByLabel('Tên bộ quà', { exact: true }).fill('Bộ quà khách hàng thử nghiệm');
  await page.getByLabel('Tên khách hàng').fill('Khách hàng A');
  await page.getByLabel('Số điện thoại').fill('0901  234 567');
  await page.getByLabel('Số bộ dự kiến').fill('4');
  await page.getByLabel('Ngân sách mỗi bộ (₫)').fill('');
  await page.getByRole('button', { name: 'Xác nhận thêm' }).click();
  await expect(destination.getByRole('alert')).toBeVisible();
  await expect(destination.getByRole('alert')).toContainText('Vui lòng nhập đủ tên, số điện thoại, số bộ dự kiến và ngân sách mỗi bộ.');
  expect(await listDrafts('employee-a')).toHaveLength(1);
  await page.getByLabel('Ngân sách mỗi bộ (₫)').fill('500000');
  await page.getByLabel('Tên bộ quà đầu tiên').fill('Bộ quà khách A');
  await page.getByRole('button', { name: 'Xác nhận thêm' }).click();
  await expect(page.getByText(/Đã tạo công việc chưa xác nhận và thêm sản phẩm đầu tiên/)).toBeVisible();

  await page.locator('.hamper-vs01__draft-inspector')
    .getByRole('button', { name: 'Đóng bảng công việc' }).click();
  await productTrigger.click();
  await page.getByRole('button', { name: 'Thêm vào bộ quà' }).click();
  await expect(destination).toBeVisible();
  await page.screenshot({ path: 'test-results/hamper-vs01-mobile-existing-destination.png', animations: 'disabled' });
  const customerDestination = page.locator('.hamper-vs01__destination-existing')
    .getByRole('button', { name: /Bộ quà khách hàng thử nghiệm/ });
  const displayDestination = page.locator('.hamper-vs01__destination-existing')
    .getByRole('button', { name: /Bộ trưng bày thử nghiệm/ });
  await expect(customerDestination).toHaveAttribute('aria-pressed', 'true');
  await expect(displayDestination).toHaveAttribute('aria-pressed', 'false');
  await displayDestination.click();
  await expect(displayDestination).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Xác nhận thêm' }).click();
  await expect(page.getByText(/Đã thêm sản phẩm vào Bộ quà 01/)).toBeVisible();
  await expect(destination).toHaveCount(0);
  const displayAfterDestinationSwitch = (await listDrafts('employee-a'))
    .find((draft) => draft.collection.collectionType === 'display');
  expect(displayAfterDestinationSwitch?.localRevision).toBe(2);
  expect(displayAfterDestinationSwitch?.collection.giftSets[0]?.lines.map((line) => ({
    barcode: line.barcode,
    quantityPerSet: line.quantityPerSet,
  }))).toEqual([
    { barcode: '8930001234567', quantityPerSet: 3 },
    { barcode: '8930001234568', quantityPerSet: 1 },
  ]);

  const allDrafts = await listDrafts('employee-a');
  expect(allDrafts).toHaveLength(2);
  const customerDraft = allDrafts.find((draft) => draft.collection.collectionType === 'customer');
  expect(customerDraft).toBeTruthy();
  expect(customerDraft?.collection).toMatchObject({
    name: 'Bộ quà khách hàng thử nghiệm',
    customer: {
      customerName: 'Khách hàng A',
      customerPhone: '0901 234 567',
      plannedSetCount: 4,
      budgetPerSet: 500000,
    },
    giftSets: [{ name: 'Bộ quà khách A', setQuantity: 1 }],
  });
  expect(remoteMutations).toEqual([]);

  await context.setOffline(false);
  await page.evaluate(() => sessionStorage.setItem('hamper-test-owner', 'employee-b'));
  await page.reload();
  await expect(page.locator('#ready')).toHaveText('ready');
  await page.locator('.hamper-vs01__header-actions').getByRole('button', { name: /^Công việc/ }).click();
  const employeeBWorkingDrawer = page.locator('.hamper-vs01__draft-inspector');
  await expect(employeeBWorkingDrawer).toBeVisible();
  await expect(employeeBWorkingDrawer).toContainText('Chưa có công việc nào đang mở.');
  await employeeBWorkingDrawer.getByRole('button', { name: 'Xem công việc cần tiếp tục' }).click();
  await expect(page.getByRole('heading', { name: 'Công việc chưa xác nhận' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Có thể tiếp tục' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Bắt đầu từ danh mục sản phẩm' })).toBeVisible();
  await page.screenshot({ path: 'test-results/hamper-vs01-employee-b-empty-working-session-recovery.png', animations: 'disabled' });
  expect(await listDrafts('employee-b')).toHaveLength(0);
  expect(await listDrafts('employee-a')).toHaveLength(2);
  const employeeBActive = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.getActiveHamperWorkingDraft('employee-b');
  });
  expect(employeeBActive).toBeUndefined();
  await expect(page.getByText('Bộ trưng bày thử nghiệm')).toHaveCount(0);
  await expect(page.getByText('Bộ quà khách hàng thử nghiệm')).toHaveCount(0);

  await page.evaluate(() => sessionStorage.setItem('hamper-test-owner', 'employee-a'));
  await page.reload();
  await expect(page.locator('#ready')).toHaveText('ready');
  await page.locator('.hamper-vs01__header-actions').getByRole('button', { name: /^Công việc/ }).click();
  const employeeAWorkingDrawer = page.locator('.hamper-vs01__draft-inspector');
  await expect(employeeAWorkingDrawer).toBeVisible();
  await employeeAWorkingDrawer.getByRole('button', { name: 'Công việc cần tiếp tục' }).click();
  await expect(page.getByRole('heading', { name: 'Công việc chưa xác nhận' })).toBeVisible();
  const displayCard = page.locator('.hamper-vs02__draft-card').filter({ hasText: 'Bộ trưng bày thử nghiệm' });
  const customerCard = page.locator('.hamper-vs02__draft-card').filter({ hasText: 'Bộ quà khách hàng thử nghiệm' });
  await expect(displayCard).toBeVisible();
  await expect(customerCard).toBeVisible();
  await page.screenshot({ path: 'test-results/hamper-vs01-working-session-recovery-list.png', animations: 'disabled' });
  await displayCard.getByRole('button', { name: 'Tiếp tục' }).click();
  await expect(page.locator('.hamper-vs01__active-draft-name')).toContainText('Bộ trưng bày thử nghiệm');
  const resumedDisplayDrawer = page.locator('.hamper-vs01__draft-inspector');
  await expect(resumedDisplayDrawer).toBeVisible();
  await resumedDisplayDrawer.getByRole('button', { name: 'Công việc cần tiếp tục' }).click();
  await expect(customerCard).toBeVisible();
  await customerCard.getByRole('button', { name: 'Tiếp tục' }).click();
  await expect(page.locator('.hamper-vs01__active-draft-name')).toContainText('Bộ quà khách hàng thử nghiệm');
  const active = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.getActiveHamperWorkingDraft('employee-a');
  });
  expect(active?.draftId).toBe(customerDraft?.draftId);
  expect(remoteMutations).toEqual([]);

  const stalePage = await context.newPage();
  await stalePage.route('**/hamper-broken-image.png', (route) => route.fulfill({ status: 404, body: '' }));
  await stalePage.setViewportSize({ width: 390, height: 844 });
  await stalePage.goto(fixture);
  await expect(stalePage.locator('#ready')).toHaveText('ready');
  const staleSnapshot = await stalePage.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.getActiveHamperWorkingDraft('employee-a');
  });
  if (!staleSnapshot) throw new Error('Expected an active employee draft in the second tab.');
  const externalEdit = await stalePage.evaluate(async (snapshot) => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.saveHamperWorkingDraft({
      ownerId: 'employee-a',
      draftId: snapshot.draftId,
      expectedLocalRevision: snapshot.localRevision,
      collection: { ...snapshot.collection, name: 'Bộ quà khách hàng — cập nhật từ tab B' },
    });
  }, staleSnapshot);
  expect(externalEdit.localRevision).toBe(staleSnapshot.localRevision + 1);
  // The Working Session drawer is an explicit surface and may be closed while another tab is active.
  // Re-open it as an employee action before attempting the stale in-memory edit.
  const draftInspector = page.locator('.hamper-vs01__draft-inspector');
  if (!(await draftInspector.isVisible())) {
    await page.locator('.hamper-vs01__header-actions').getByRole('button', { name: /^Công việc/ }).click();
  }
  await expect(draftInspector).toBeVisible();
  await expect(draftInspector.getByRole('button', { name: 'Tăng số lượng trong một bộ' })).toBeVisible();
  await draftInspector.getByRole('button', { name: 'Tăng số lượng trong một bộ' }).click();
  await expect(draftInspector.getByRole('alert')).toBeVisible();
  await expect(draftInspector.getByRole('alert')).toContainText('công việc chưa xác nhận vừa được thay đổi ở một nơi khác.');
  const latestAfterConflict = await stalePage.evaluate(async (draftId) => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.getHamperWorkingDraft('employee-a', draftId);
  }, staleSnapshot.draftId);
  expect(latestAfterConflict?.collection.name).toBe('Bộ quà khách hàng — cập nhật từ tab B');
  expect(latestAfterConflict?.collection.giftSets[0]?.lines[0]?.quantityPerSet).toBe(1);
  await page.screenshot({ path: 'test-results/hamper-vs01-stale-tab-conflict.png', animations: 'disabled' });
  await expect(page.locator('.hamper-vs01__active-draft-name')).toContainText('Bộ quà khách hàng — cập nhật từ tab B');
  await stalePage.close();

  await page.locator('.hamper-vs01__draft-inspector').getByRole('button', { name: 'Đóng bảng công việc' }).click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await search.fill('Bơ lạt Anchor');
  await productTrigger.click();
  const desktopDetail = page.locator('.hamper-vs01__inspector .hamper-vs01__detail');
  await expect(desktopDetail).toBeVisible();
  await page.screenshot({ path: 'test-results/hamper-vs01-desktop-inspector.png', animations: 'disabled' });
  await desktopDetail.getByRole('button', { name: 'Đóng chi tiết' }).click();
  await expect(productTrigger).toBeFocused();

  await page.setViewportSize({ width: 900, height: 900 });
  const tabletLayout = await page.evaluate(() => ({
    workspaceDisplay: getComputedStyle(document.querySelector('.hamper-vs01__workspace')!).display,
    inspectorDisplay: getComputedStyle(document.querySelector('.hamper-vs01__inspector')!).display,
    columnCount: getComputedStyle(document.querySelector('.hamper-vs01__workspace')!).gridTemplateColumns.split(/\s+/).length,
  }));
  expect(tabletLayout.workspaceDisplay).toBe('grid');
  expect(tabletLayout.inspectorDisplay).not.toBe('none');
  expect(tabletLayout.columnCount).toBe(2);
  await productTrigger.click();
  await expect(page.locator('.hamper-vs01__inspector .hamper-vs01__detail')).toBeVisible();
  await expect(page.locator('.hamper-vs01__mobile-detail')).toHaveCount(0);
  await page.screenshot({ path: 'test-results/hamper-vs01-tablet-inspector.png', animations: 'disabled' });
  await page.locator('.hamper-vs01__inspector .hamper-vs01__detail')
    .getByRole('button', { name: 'Đóng chi tiết' }).click();
  await expect(productTrigger).toBeFocused();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.motion-boundary')).toHaveAttribute('data-motion-preference', 'reduced');
  await productTrigger.click();
  const reducedMotionSheet = page.locator('.hamper-vs01__mobile-detail-sheet');
  await expect(reducedMotionSheet).toBeVisible();
  await page.screenshot({ path: 'test-results/hamper-vs01-mobile-reduced-motion.png', animations: 'disabled' });
  const reducedMotionDurationMs = await reducedMotionSheet.evaluate((element) => {
    const duration = getComputedStyle(element).animationDuration.split(',')[0].trim();
    return duration.endsWith('ms') ? parseFloat(duration) : parseFloat(duration) * 1000;
  });
  expect(reducedMotionDurationMs).toBeLessThanOrEqual(0.01);
  await page.keyboard.press('Escape');
  await expect(reducedMotionSheet).toHaveCount(0);
});
