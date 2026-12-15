import { expect, test } from '@playwright/test';

test('HMP-RD-04 migrates one v3 employee draft and supports isolated multi-draft persistence', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const remove = indexedDB.deleteDatabase('retailos-hamper-feature');
    remove.onsuccess = () => {
      const request = indexedDB.open('retailos-hamper-feature', 3);
      request.onupgradeneeded = () => {
        const db = request.result;
        db.createObjectStore('catalog', { keyPath: 'key' });
        db.createObjectStore('working-state', { keyPath: 'userId' });
        db.createObjectStore('shared-cache', { keyPath: 'key' });
        db.createObjectStore('mutation-journal', { keyPath: 'key' });
      };
      request.onerror = () => reject(request.error ?? new Error('Could not create v3 fixture database.'));
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction('working-state', 'readwrite');
        tx.objectStore('working-state').put({
          userId: 'employee-a',
          schemaVersion: 1,
          selectedHamper: null,
          hamperName: 'Bản nháp legacy',
          draftItems: [{ lineId: 'legacy-line-1', goldcode: '000123', barcode: '893000123', quantity: 2 }],
          dirty: true,
          updatedAt: '2026-12-15T10:00:00.000Z',
        });
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => reject(tx.error ?? new Error('Could not seed v3 draft.'));
      };
    };
    remove.onerror = () => reject(remove.error ?? new Error('Could not reset fixture database.'));
    remove.onblocked = () => reject(new Error('Fixture database reset was blocked.'));
  }));

  await page.goto('/tests/fixtures/hamper-draft-store.html');
  await expect(page.locator('#ready')).toHaveText('ready');

  const migrated = await page.evaluate(async () => (window as any).__hamperDraftStore.list('employee-a'));
  expect(migrated).toHaveLength(1);
  expect(migrated[0]).toMatchObject({
    draftId: 'legacy:employee-a',
    ownerId: 'employee-a',
    localRevision: 0,
    baseCollectionId: null,
    collection: {
      collectionType: 'display',
      name: 'Bản nháp legacy',
      giftSets: [{
        setQuantity: 1,
        lines: [{ goldcode: '000123', quantityPerSet: 2 }],
      }],
    },
  });

  expect(migrated[0].collection.giftSets[0].giftSetId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  expect(migrated[0].collection.giftSets[0].lines[0].lineId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);

  const legacyMirror = await page.evaluate(async () => {
    const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts');
    const current = await local.getHamperWorkingState('employee-a');
    await local.saveHamperWorkingState({ ...current, hamperName: 'Bản nháp legacy đã cập nhật' });
    const drafts: any = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    const rows = await drafts.listHamperWorkingDrafts('employee-a');
    return rows.find((row: any) => row.draftId === 'legacy:employee-a');
  });
  expect(legacyMirror.collection.name).toBe('Bản nháp legacy đã cập nhật');
  expect(legacyMirror.localRevision).toBe(1);

  const second = await page.evaluate(async () => (window as any).__hamperDraftStore.create({
    ownerId: 'employee-a',
    collection: {
      collectionType: 'customer',
      name: 'Khách A',
      customer: { customerName: 'Khách A', customerPhone: '0900000000', plannedSetCount: 5, budgetPerSet: 500000 },
      giftSets: [{ giftSetId: '33333333-3333-4333-8333-333333333333', name: 'Set B', setQuantity: 2, lines: [] }],
    },
  }));
  expect(second.localRevision).toBe(0);

  const intent = {
    requestId: '11111111-1111-4111-8111-111111111111',
    collectionId: null,
    expectedRemoteRevision: 0,
    payloadFingerprint: 'normalized-payload-fingerprint',
    createdAt: '2026-12-15T12:00:00.000Z',
    outcomeUnknown: true,
  };
  const pendingCommit = await page.evaluate(async ({ draftId, intent }) => {
    const store: any = (window as any).__hamperDraftStore;
    const draft = (await store.list('employee-a')).find((row: any) => row.draftId === draftId);
    return store.save({
      ownerId: 'employee-a',
      draftId,
      expectedLocalRevision: 0,
      collection: draft.collection,
      commitIntent: intent,
    });
  }, { draftId: second.draftId, intent });
  expect(pendingCommit.localRevision).toBe(1);
  const blockedEdit = await page.evaluate(async (draftId) => {
    try {
      const store: any = (window as any).__hamperDraftStore;
      const draft = await store.getActive('employee-a');
      await store.save({
        ownerId: 'employee-a',
        draftId,
        expectedLocalRevision: draft.localRevision,
        collection: draft.collection,
      });
      return 'unexpected-success';
    } catch (error) {
      return String((error as Error).message);
    }
  }, second.draftId);
  expect(blockedEdit).toContain('COMMIT_INTENT_UNRESOLVED');

  const resolvedCollectionId = '22222222-2222-4222-8222-222222222222';
  const resolvedCommit = await page.evaluate(async ({ draftId, intent, resolvedCollectionId }) => {
    const store: any = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.resolveHamperWorkingDraftCommitIntent({
      ownerId: 'employee-a',
      draftId,
      requestId: intent.requestId,
      collectionId: resolvedCollectionId,
      committedRevision: 1,
    });
  }, { draftId: second.draftId, intent, resolvedCollectionId });
  expect(resolvedCommit).toMatchObject({
    localRevision: 2,
    baseCollectionId: resolvedCollectionId,
    baseRemoteRevision: 1,
    commitIntent: null,
  });
  await expect.poll(async () => page.evaluate(async () => (window as any).__hamperDraftStore.list('employee-a').then((rows: unknown[]) => rows.length))).toBe(2);

  const rejectedIntent = await page.evaluate(async () => {
    const store: any = (window as any).__hamperDraftStore;
    const draft = await store.create({
      ownerId: 'employee-a',
      draftId: 'rejected-draft',
      collection: {
        collectionType: 'display',
        name: 'Draft with definitive rejection',
        customer: null,
        giftSets: [{ giftSetId: '44444444-4444-4444-8444-444444444444', name: 'Set', setQuantity: 1, lines: [] }],
      },
    });
    return store.save({
      ownerId: 'employee-a',
      draftId: draft.draftId,
      expectedLocalRevision: 0,
      collection: draft.collection,
      commitIntent: {
        requestId: '55555555-5555-4555-8555-555555555555',
        collectionId: null,
        expectedRemoteRevision: 0,
        payloadFingerprint: 'definitive-rejection-fixture',
        createdAt: '2026-12-15T12:00:00.000Z',
        outcomeUnknown: true,
      },
    });
  });
  expect(rejectedIntent.localRevision).toBe(1);
  const networkErrorGuard = await page.evaluate(async () => {
    const store: any = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    try {
      await store.rejectHamperWorkingDraftCommitIntent({
        ownerId: 'employee-a',
        draftId: 'rejected-draft',
        requestId: '55555555-5555-4555-8555-555555555555',
        sqlState: 'FETCH_ERROR',
      });
      return 'unexpected-success';
    } catch (error) {
      return String((error as Error).message);
    }
  });
  expect(networkErrorGuard).toContain('SQLSTATE');
  const rejected = await page.evaluate(async () => {
    const store: any = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.rejectHamperWorkingDraftCommitIntent({
      ownerId: 'employee-a',
      draftId: 'rejected-draft',
      requestId: '55555555-5555-4555-8555-555555555555',
      sqlState: '22023',
    });
  });
  expect(rejected).toMatchObject({ localRevision: 2, commitIntent: null });


  const saved = await page.evaluate(async () => {
    const rows = await (window as any).__hamperDraftStore.list('employee-a');
    const legacy = rows.find((row: any) => row.draftId === 'legacy:employee-a');
    return (window as any).__hamperDraftStore.save({
      ownerId: 'employee-a',
      draftId: legacy.draftId,
      expectedLocalRevision: 1,
      collection: {
        ...legacy.collection,
        giftSets: [{ ...legacy.collection.giftSets[0], setQuantity: 3 }],
      },
    });
  });
  expect(saved.localRevision).toBe(2);
  expect(saved.collection.giftSets[0].setQuantity).toBe(3);

  const staleWrite = await page.evaluate(async () => {
    try {
      await (window as any).__hamperDraftStore.save({
        ownerId: 'employee-a',
        draftId: 'legacy:employee-a',
        expectedLocalRevision: 0,
        collection: {
          collectionType: 'display',
          name: 'stale',
          customer: null,
          giftSets: [],
        },
      });
      return 'unexpected-success';
    } catch (error) {
      return String((error as Error).message);
    }
  });
  expect(staleWrite).toContain('LOCAL_REVISION_CONFLICT');

  await page.evaluate(async (draftId) => (window as any).__hamperDraftStore.activate('employee-a', draftId), second.draftId);
  const active = await page.evaluate(async () => (window as any).__hamperDraftStore.getActive('employee-a'));
  expect(active.draftId).toBe(second.draftId);

  await page.evaluate(async () => { const local: any = await import('/src/features/seasonal/hamper/hamperLocalStore.ts'); await local.clearHamperWorkingState('employee-a'); });
  const remaining = await page.evaluate(async () => (window as any).__hamperDraftStore.list('employee-a'));
  expect(remaining.map((row: any) => row.draftId).sort()).toEqual([second.draftId, 'rejected-draft', 'legacy:employee-a'].sort());
  const otherEmployee = await page.evaluate(async () => (window as any).__hamperDraftStore.list('employee-b'));
  expect(otherEmployee).toEqual([]);
});
