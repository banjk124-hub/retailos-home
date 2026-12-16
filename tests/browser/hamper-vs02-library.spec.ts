import { expect, test } from '@playwright/test';

const fixture = '/tests/fixtures/hamper-vs01.html';

test('HMP-RD-05 VS-02 isolates corrupt drafts and provides the full owner-scoped Draft Library lifecycle', async ({ page, context }) => {
  await context.addInitScript(() => {
    const encode = (value: string) => btoa(value).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
    const ownerId = sessionStorage.getItem('hamper-test-owner') || 'employee-a';
    const now = Math.floor(Date.now() / 1000);
    const header = encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = encode(JSON.stringify({
      sub: ownerId, aud: 'authenticated', role: 'authenticated',
      email: ownerId + '@example.test', iat: now, exp: now + 3600,
    }));
    const key = 'retailos.supabase.auth.v1';
    const existing = localStorage.getItem(key);
    let existingOwner: string | undefined;
    try { existingOwner = existing ? JSON.parse(existing)?.user?.id : undefined; } catch { existingOwner = undefined; }
    if (existingOwner !== ownerId) {
      localStorage.setItem(key, JSON.stringify({
        access_token: header + '.' + payload + '.fixture-signature',
        token_type: 'bearer', expires_in: 3600, expires_at: now + 3600,
        refresh_token: 'fixture-refresh-token',
        user: {
          id: ownerId, aud: 'authenticated', role: 'authenticated',
          email: ownerId + '@example.test',
          app_metadata: { provider: 'email', providers: ['email'] },
          user_metadata: {}, created_at: new Date().toISOString(),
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

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(fixture + '?reset=1');
  await expect(page.locator('#ready')).toHaveText('ready');

  const seeded = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    const setA = crypto.randomUUID();
    const setB = crypto.randomUUID();
    const display = await store.createHamperWorkingDraft({
      ownerId: 'employee-a',
      collection: {
        collectionType: 'display',
        name: 'Bộ trưng bày kiểm thử',
        customer: null,
        giftSets: [
          { giftSetId: setA, name: 'Bộ quà 01', setQuantity: 2, lines: [{ lineId: crypto.randomUUID(), goldcode: '000123', barcode: '8930001234567', quantityPerSet: 2 }] },
          { giftSetId: setB, name: 'Bộ quà 02', setQuantity: 1, lines: [{ lineId: crypto.randomUUID(), goldcode: '000456', barcode: '8930004567890', quantityPerSet: 1 }] },
        ],
      },
    });
    await store.updateHamperWorkingDraftContext({
      ownerId: 'employee-a', draftId: display.draftId,
      expectedLocalRevision: display.localRevision, selectedGiftSetId: setB,
    });
    const customer = await store.createHamperWorkingDraft({
      ownerId: 'employee-a',
      collection: {
        collectionType: 'customer',
        name: 'Bộ quà khách hàng kiểm thử',
        customer: { customerName: 'Khách A', customerPhone: '0900000000', plannedSetCount: 3, budgetPerSet: 500000 },
        giftSets: [{ giftSetId: crypto.randomUUID(), name: 'Set khách A', setQuantity: 1, lines: [] }],
      },
    });
    const pending = await store.createHamperWorkingDraft({
      ownerId: 'employee-a',
      collection: {
        collectionType: 'display', name: 'Giao dịch đang chờ đối chiếu', customer: null,
        giftSets: [{ giftSetId: crypto.randomUUID(), name: 'Set pending', setQuantity: 1, lines: [] }],
      },
    });
    await store.saveHamperWorkingDraft({
      ownerId: 'employee-a', draftId: pending.draftId,
      expectedLocalRevision: pending.localRevision, collection: pending.collection,
      commitIntent: {
        requestId: crypto.randomUUID(), collectionId: null, expectedRemoteRevision: 0,
        payloadFingerprint: 'vs02-pending-intent', createdAt: new Date().toISOString(), outcomeUnknown: true,
      },
    });
    return { displayDraftId: display.draftId, secondGiftSetId: setB, customerDraftId: customer.draftId };
  });

  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('retailos-hamper-feature', 5);
    request.onerror = () => reject(request.error ?? new Error('Could not open v5 database.'));
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(['working-drafts', 'active-working-drafts'], 'readwrite');
      tx.objectStore('working-drafts').put({
        draftId: 'corrupt-draft-a',
        ownerId: 'employee-a',
        schemaVersion: 999,
        localRevision: 7,
        collection: { collectionType: 'invalid', name: 'Damaged record', giftSets: [] },
        opaquePayload: { mustPreserve: true, source: 'vs02-fixture' },
      });
      tx.objectStore('active-working-drafts').put({
        ownerId: 'employee-a', draftId: 'corrupt-draft-a', updatedAt: new Date().toISOString(),
      });
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error ?? new Error('Could not seed corrupt draft.'));
    };
  }));

  await page.reload();
  await expect(page.locator('#ready')).toHaveText('ready');
  await page.getByRole('button', { name: /Bản nháp/ }).click();
  await expect(page.getByRole('heading', { name: 'Bản nháp trên thiết bị này' })).toBeVisible();

  const displayCard = page.locator('.hamper-vs02__draft-card').filter({ hasText: 'Bộ trưng bày kiểm thử' });
  const customerCard = page.locator('.hamper-vs02__draft-card').filter({ hasText: 'Bộ quà khách hàng kiểm thử' });
  const pendingCard = page.locator('.hamper-vs02__draft-card').filter({ hasText: 'Giao dịch đang chờ đối chiếu' });
  await expect(displayCard).toBeVisible();
  await expect(customerCard).toBeVisible();
  await expect(pendingCard).toBeVisible();
  await expect(page.locator('.hamper-vs02__recovery-card').filter({ hasText: 'corrupt-draft-a' })).toBeVisible();

  await displayCard.getByRole('button', { name: /Bộ trưng bày kiểm thử/ }).click();
  await expect(page.locator('.hamper-vs02__inspector-name')).toHaveText('Bộ trưng bày kiểm thử');
  await expect(page.locator('.hamper-vs02__set-list')).toContainText('Bộ quà 01');
  await expect(page.locator('.hamper-vs02__set-list')).toContainText('Bộ quà 02');
  await page.screenshot({ path: 'test-results/hamper-vs02-desktop-library-inspector.png', animations: 'disabled' });

  await displayCard.locator('summary').click();
  await displayCard.getByRole('button', { name: 'Đổi tên' }).click();
  const renameDialog = page.getByRole('dialog', { name: 'Đổi tên bản nháp' });
  await expect(renameDialog).toBeVisible();
  await renameDialog.getByLabel('Tên bản nháp').fill('Bộ trưng bày đã đổi tên');
  await renameDialog.getByRole('button', { name: 'Lưu tên' }).click();
  await expect(page.locator('.hamper-vs02__draft-card').filter({ hasText: 'Bộ trưng bày đã đổi tên' })).toBeVisible();

  await pendingCard.locator('summary').click();
  await expect(pendingCard.getByRole('button', { name: 'Đổi tên' })).toBeDisabled();
  await expect(pendingCard.getByRole('button', { name: 'Xóa bản nháp' })).toBeDisabled();

  await customerCard.locator('summary').click();
  await customerCard.getByRole('button', { name: 'Xóa bản nháp' }).click();
  const deleteDialog = page.getByRole('alertdialog', { name: 'Xóa bản nháp này?' });
  await expect(deleteDialog).toContainText('Bộ quà khách hàng kiểm thử');
  await expect(deleteDialog).toContainText('Không có Pick Collection đã Commit nào bị Archive hoặc xóa.');
  await deleteDialog.getByRole('button', { name: 'Xóa bản nháp' }).click();
  await expect(page.locator('.hamper-vs02__draft-card').filter({ hasText: 'Bộ quà khách hàng kiểm thử' })).toHaveCount(0);

  const recoveryCard = page.locator('.hamper-vs02__recovery-card').filter({ hasText: 'corrupt-draft-a' });
  const downloadPromise = page.waitForEvent('download');
  await recoveryCard.getByRole('button', { name: 'Xuất dữ liệu gốc' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toContain('corrupt-draft-a');
  await recoveryCard.getByRole('button', { name: 'Thử khôi phục' }).click();
  await expect(page.getByRole('alert')).toContainText('chưa tương thích');
  await expect(recoveryCard).toBeVisible();

  const quarantineRaw = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    const library = await store.listHamperDraftLibrary('employee-a');
    const item = library.quarantined.find((entry) => entry.originalDraftId === 'corrupt-draft-a');
    return item ? store.getHamperQuarantinedDraft('employee-a', item.quarantineId) : undefined;
  });
  expect(quarantineRaw).toMatchObject({
    rawRecord: { schemaVersion: 999, opaquePayload: { mustPreserve: true, source: 'vs02-fixture' } },
  });

  const ownerB = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.listHamperDraftLibrary('employee-b');
  });
  expect(ownerB).toEqual({ drafts: [], quarantined: [] });
  expect(remoteMutations).toEqual([]);

  const renamedCard = page.locator('.hamper-vs02__draft-card').filter({ hasText: 'Bộ trưng bày đã đổi tên' });
  await renamedCard.getByRole('button', { name: 'Tiếp tục' }).click();
  await expect(page.locator('.hamper-vs01__active-draft-name')).toContainText('Bộ trưng bày đã đổi tên');
  await expect(page.locator('.hamper-vs01__field select')).toHaveValue(seeded.secondGiftSetId);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Mở thư viện bản nháp' }).click();
  await expect(page.locator('.hamper-vs02__layout')).toHaveCSS('display', 'flex');
  await expect(renamedCard.getByRole('button', { name: /Bộ trưng bày đã đổi tên/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.hamper-vs02__inspector-name')).toHaveText('Bộ trưng bày đã đổi tên');
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(mobileOverflow).toBe(false);
  await page.screenshot({ path: 'test-results/hamper-vs02-mobile-library.png', animations: 'disabled' });
});
