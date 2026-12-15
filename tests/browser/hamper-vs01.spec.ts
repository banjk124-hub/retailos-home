import { expect, test } from '@playwright/test';

const fixture = '/tests/fixtures/hamper-vs01.html';

test('HMP-RD-05 VS-01 preserves catalog context, creates independent local drafts and isolates employee ownership', async ({ page, context }) => {
  await page.addInitScript(() => {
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
    localStorage.setItem('retailos.supabase.auth.v1', JSON.stringify({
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
  });

  const remoteMutations: string[] = [];
  page.on('request', (request) => {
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
  await page.getByRole('button', { name: 'Tạo bộ quà mới' }).click();
  await page.getByLabel('Tên bộ quà', { exact: true }).fill('Bộ trưng bày thử nghiệm');

  await context.setOffline(true);
  await page.getByRole('button', { name: 'Xác nhận thêm' }).click();
  await expect(page.getByText(/Đã tạo bản nháp và thêm sản phẩm đầu tiên/)).toBeVisible();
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
    .getByRole('button', { name: 'Đóng bảng bản nháp' }).click();
  await productTrigger.click();
  await page.getByRole('button', { name: 'Thêm vào bộ quà' }).click();
  await page.getByRole('button', { name: 'Tạo bộ quà mới' }).click();
  await page.getByRole('button', { name: 'Bộ khách hàng' }).click();
  await page.getByLabel('Tên bộ quà', { exact: true }).fill('Bộ quà khách hàng thử nghiệm');
  await page.getByLabel('Tên khách hàng').fill('Khách hàng A');
  await page.getByLabel('Số điện thoại').fill('0901  234 567');
  await page.getByLabel('Số bộ dự kiến').fill('4');
  await page.getByLabel('Ngân sách mỗi bộ (₫)').fill('');
  await page.getByRole('button', { name: 'Xác nhận thêm' }).click();
  await expect(page.getByRole('alert')).toContainText('Vui lòng nhập đủ tên, số điện thoại, số bộ dự kiến và ngân sách mỗi bộ.');
  expect(await listDrafts('employee-a')).toHaveLength(1);
  await page.getByLabel('Ngân sách mỗi bộ (₫)').fill('500000');
  await page.getByLabel('Tên bộ quà đầu tiên').fill('Bộ quà khách A');
  await page.getByRole('button', { name: 'Xác nhận thêm' }).click();
  await expect(page.getByText(/Đã tạo bản nháp và thêm sản phẩm đầu tiên/)).toBeVisible();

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
  await page.getByRole('button', { name: /Bản nháp/ }).click();
  await expect(page.getByText('Chưa có bản nháp nào')).toBeVisible();
  expect(await listDrafts('employee-b')).toHaveLength(0);
  expect(await listDrafts('employee-a')).toHaveLength(2);
  const employeeBActive = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.getActiveHamperWorkingDraft('employee-b');
  });
  expect(employeeBActive).toBeNull();
  await expect(page.getByText('Bộ trưng bày thử nghiệm')).toHaveCount(0);
  await expect(page.getByText('Bộ quà khách hàng thử nghiệm')).toHaveCount(0);

  await page.evaluate(() => sessionStorage.setItem('hamper-test-owner', 'employee-a'));
  await page.reload();
  await expect(page.locator('#ready')).toHaveText('ready');
  await page.getByRole('button', { name: /Bản nháp/ }).click();
  await expect(page.getByRole('heading', { name: 'Bộ quà đang làm' })).toBeVisible();
  await expect(page.getByText('Bộ quà khách hàng thử nghiệm')).toBeVisible();
  const active = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.getActiveHamperWorkingDraft('employee-a');
  });
  expect(active?.draftId).toBe(customerDraft?.draftId);
  expect(remoteMutations).toEqual([]);

  await page.locator('.hamper-vs01__draft-inspector').getByRole('button', { name: 'Đóng bảng bản nháp' }).click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await search.fill('Bơ lạt Anchor');
  await productTrigger.click();
  const desktopDetail = page.locator('.hamper-vs01__inspector .hamper-vs01__detail');
  await expect(desktopDetail).toBeVisible();
  await desktopDetail.getByRole('button', { name: 'Đóng chi tiết' }).click();
  await expect(productTrigger).toBeFocused();
});
