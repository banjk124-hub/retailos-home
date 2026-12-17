import { expect, test } from '@playwright/test';

const fixture = '/tests/fixtures/hamper-vs01.html';

test('HMP-RA-03D Working Session recovery resumes local work, protects pending commit and quarantines corrupt records', async ({ page, context }) => {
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
    return { displayWorkingSessionId: display.draftId, secondGiftSetId: setB };
  });

  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('retailos-hamper-feature', 5);
    request.onerror = () => reject(request.error ?? new Error('Could not open v5 database.'));
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(['working-drafts', 'active-working-drafts'], 'readwrite');
      tx.objectStore('working-drafts').put({
        draftId: 'corrupt-working-session-a',
        ownerId: 'employee-a',
        schemaVersion: 999,
        localRevision: 7,
        collection: { collectionType: 'invalid', name: 'Damaged record', giftSets: [] },
        opaquePayload: { mustPreserve: true, source: 'ra03d-fixture' },
      });
      tx.objectStore('active-working-drafts').put({
        ownerId: 'employee-a', draftId: 'corrupt-working-session-a', updatedAt: new Date().toISOString(),
      });
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error ?? new Error('Could not seed corrupt Working Session.'));
    };
  }));

  await page.reload();
  await expect(page.locator('#ready')).toHaveText('ready');
  await page.locator('.hamper-vs01__header-actions').getByRole('button', { name: /^Công việc/ }).click();
  const workingDrawer = page.locator('.hamper-vs01__draft-inspector');
  await expect(workingDrawer).toBeVisible();
  await workingDrawer.getByRole('button', { name: /^(Công việc|Xem công việc) cần tiếp tục$/ }).click();
  await expect(page.getByRole('heading', { name: 'Công việc chưa xác nhận' })).toBeVisible();

  const displayCard = page.locator('.hamper-vs02__draft-card').filter({ hasText: 'Bộ trưng bày kiểm thử' });
  const customerCard = page.locator('.hamper-vs02__draft-card').filter({ hasText: 'Bộ quà khách hàng kiểm thử' });
  const pendingCard = page.locator('.hamper-vs02__draft-card').filter({ hasText: 'Giao dịch đang chờ đối chiếu' });
  const quarantineCard = page.locator('.hamper-vs02__recovery-card');

  await expect(displayCard).toBeVisible();
  await expect(customerCard).toBeVisible();
  await expect(pendingCard).toBeVisible();
  await expect(pendingCard.getByRole('button', { name: /Đối chiếu|khôi phục/i })).toBeEnabled();
  await expect(pendingCard.getByRole('button', { name: 'Bỏ công việc' })).toBeDisabled();
  await expect(quarantineCard).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Có thể tiếp tục' })).toBeVisible();

  // A customer Collection can be explicitly abandoned, while a pending Commit Intent cannot.
  await customerCard.getByRole('button', { name: 'Bỏ công việc' }).click();
  const abandonDialog = page.getByRole('alertdialog', { name: 'Bỏ công việc chưa xác nhận?' });
  await expect(abandonDialog).toContainText('Bộ quà khách hàng kiểm thử');
  await expect(abandonDialog).toContainText('Không có Hamper đã cam kết nào bị ảnh hưởng.');
  await abandonDialog.getByRole('button', { name: 'Xác nhận bỏ công việc' }).click();
  await expect(customerCard).toHaveCount(0);

  // Export must preserve the original quarantined payload; restore must not discard an invalid record.
  const downloadPromise = page.waitForEvent('download');
  await quarantineCard.getByRole('button', { name: 'Xuất dữ liệu' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toContain('corrupt-working-session-a');
  await quarantineCard.getByRole('button', { name: 'Thử khôi phục' }).click();
  await expect(page.locator('.hamper-vs02__notice.is-error[role="alert"]')).toContainText('Bản ghi gốc vẫn chưa tương thích');
  await expect(quarantineCard).toBeVisible();

  const quarantineRaw = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    const library = await store.listHamperDraftLibrary('employee-a');
    const item = library.quarantined.find((entry) => entry.originalDraftId === 'corrupt-working-session-a');
    return item ? store.getHamperQuarantinedDraft('employee-a', item.quarantineId) : undefined;
  });
  expect(quarantineRaw).toMatchObject({
    rawRecord: { schemaVersion: 999, opaquePayload: { mustPreserve: true, source: 'ra03d-fixture' } },
  });

  const ownerB = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.listHamperDraftLibrary('employee-b');
  });
  expect(ownerB).toEqual({ drafts: [], quarantined: [] });
  expect(remoteMutations).toEqual([]);

  // Resume is contextual: it closes recovery and restores the local Collection/Gift Set context.
  await displayCard.getByRole('button', { name: 'Tiếp tục' }).click();
  await expect(page.locator('.hamper-vs01__active-draft-name')).toContainText('Bộ trưng bày kiểm thử');
  await expect(page.locator('.hamper-vs01__field select')).toHaveValue(seeded.secondGiftSetId);
  await expect(page.locator('.hamper-vs02')).toHaveCount(0);

  // The same recovery path remains responsive on mobile without horizontal overflow.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.hamper-vs01__header-actions').getByRole('button', { name: /^Công việc/ }).click();
  const mobileWorkingDrawer = page.locator('.hamper-vs01__draft-inspector');
  await expect(mobileWorkingDrawer).toBeVisible();
  await mobileWorkingDrawer.getByRole('button', { name: 'Công việc cần tiếp tục' }).click();
  await expect(page.locator('.hamper-vs02')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Công việc chưa xác nhận' })).toBeVisible();
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(mobileOverflow).toBe(false);
  await page.screenshot({ path: 'test-results/hamper-working-session-recovery-mobile.png', animations: 'disabled' });
});
