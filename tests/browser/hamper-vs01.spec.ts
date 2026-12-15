import { expect, test } from '@playwright/test';

const fixture = '/tests/fixtures/hamper-vs01.html';

test('HMP-RD-05 VS-01 browses read-only, adds explicitly to a local multi-draft and resumes offline', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase('retailos-hamper-feature');
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error('Could not reset Hamper feature database.'));
    request.onblocked = () => reject(new Error('Hamper feature database reset was blocked.'));
  }));

  await page.addInitScript(() => {
    const encode = (value: string) => btoa(value).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
    const now = Math.floor(Date.now() / 1000);
    const header = encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = encode(JSON.stringify({
      sub: 'employee-a',
      aud: 'authenticated',
      role: 'authenticated',
      email: 'employee-a@example.test',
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
        id: 'employee-a',
        aud: 'authenticated',
        role: 'authenticated',
        email: 'employee-a@example.test',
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

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(fixture);
  await expect(page.locator('#ready')).toHaveText('ready');
  await expect(page.getByRole('heading', { name: 'Danh mục sản phẩm' })).toBeVisible();
  await expect(page.getByPlaceholder('Tên sản phẩm, mã hàng hoặc mã vạch…')).toBeEnabled();

  const beforeBrowse = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.listHamperWorkingDrafts('employee-a');
  });
  expect(beforeBrowse).toHaveLength(0);

  const search = page.getByPlaceholder('Tên sản phẩm, mã hàng hoặc mã vạch…');
  await search.fill('Bơ lạt Anchor');
  const productTrigger = page.getByRole('button', { name: /Bơ lạt Anchor 200G/ }).first();
  await expect(productTrigger).toBeVisible();
  await productTrigger.click();

  const detail = page.getByRole('dialog', { name: 'Chi tiết sản phẩm' });
  await expect(detail).toBeVisible();
  await expect(page.getByRole('button', { name: 'Đóng chi tiết' })).toBeFocused();
  await page.getByRole('button', { name: 'Tăng số lượng' }).click();
  await expect(page.getByText(/Số lượng dự kiến cao hơn tồn hiện tại/)).toBeVisible();

  const afterInspection = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.listHamperWorkingDrafts('employee-a');
  });
  expect(afterInspection).toHaveLength(0);

  await page.keyboard.press('Escape');
  await expect(detail).toHaveCount(0);
  await expect(productTrigger).toBeFocused();
  await expect(search).toHaveValue('Bơ lạt Anchor');

  await productTrigger.click();
  await page.getByRole('button', { name: 'Tăng số lượng' }).click();
  await page.getByRole('button', { name: 'Thêm vào bộ quà' }).click();

  const destination = page.getByRole('dialog', { name: 'Thêm vào bộ quà nào?' });
  await expect(destination).toBeVisible();
  await page.getByRole('button', { name: 'Tạo bộ quà mới' }).click();
  await page.getByLabel('Tên bộ quà', { exact: true }).fill('Bộ quà thử nghiệm');
  
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Xác nhận thêm' }).click();
  await expect(page.getByText(/Đã tạo bản nháp và thêm sản phẩm đầu tiên/)).toBeVisible();

  const saved = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    const rows = await store.listHamperWorkingDrafts('employee-a');
    return rows;
  });
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({
    ownerId: 'employee-a',
    localRevision: 0,
    baseCollectionId: null,
    collection: {
      collectionType: 'display',
      name: 'Bộ quà thử nghiệm',
      giftSets: [{
        setQuantity: 1,
        lines: [{ goldcode: '000123', barcode: '8930001234567', quantityPerSet: 2 }],
      }],
    },
  });
  expect(saved[0].collection.giftSets[0].lines[0].priceBaseline).toMatchObject({
    appliedPrice: 103500,
    releaseId: 'vs01-fixture-release',
    snapshotDate: '2026-12-15',
  });
  expect(remoteMutations).toEqual([]);

  await context.setOffline(false);
  await page.reload();
  await expect(page.locator('#ready')).toHaveText('ready');
  await page.getByRole('button', { name: /Bản nháp/ }).click();
  await expect(page.getByRole('heading', { name: 'Bộ quà đang làm' })).toBeVisible();
  await expect(page.getByText('Bộ quà thử nghiệm')).toBeVisible();
  await expect(page.getByText(/Tồn hiện tại không còn đáp ứng số lượng trong một bộ/)).toBeVisible();

  const active = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.getActiveHamperWorkingDraft('employee-a');
  });
  expect(active?.draftId).toBe(saved[0].draftId);
  expect(remoteMutations).toEqual([]);
});
