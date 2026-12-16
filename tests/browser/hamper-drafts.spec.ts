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

  const renamed = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.renameHamperWorkingDraft({
      ownerId: 'employee-a',
      draftId: 'legacy:employee-a',
      expectedLocalRevision: 2,
      name: 'Bản nháp legacy đã đổi tên',
    });
  });
  expect(renamed).toMatchObject({ localRevision: 3, collection: { name: 'Bản nháp legacy đã đổi tên' } });
  const staleRename = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    try {
      await store.renameHamperWorkingDraft({
        ownerId: 'employee-a',
        draftId: 'legacy:employee-a',
        expectedLocalRevision: 2,
        name: 'Tên cũ không được phép ghi đè',
      });
      return 'unexpected-success';
    } catch (error) {
      return String((error as Error).message);
    }
  });
  expect(staleRename).toContain('LOCAL_REVISION_CONFLICT');
  const staleDelete = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    try {
      await store.deleteHamperWorkingDraft('employee-a', 'legacy:employee-a', 2);
      return 'unexpected-success';
    } catch (error) {
      return String((error as Error).message);
    }
  });
  expect(staleDelete).toContain('LOCAL_REVISION_CONFLICT');
  const preservedAfterStaleDelete = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.getHamperWorkingDraft('employee-a', 'legacy:employee-a');
  });
  expect(preservedAfterStaleDelete).toMatchObject({
    localRevision: 3,
    collection: { name: 'Bản nháp legacy đã đổi tên' },
  });

  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('retailos-hamper-feature', 5);
    request.onerror = () => reject(request.error ?? new Error('Could not open v5 draft fixture.'));
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction(['working-drafts', 'active-working-drafts'], 'readwrite');
      tx.objectStore('working-drafts').put({
        draftId: 'corrupt-draft-a',
        ownerId: 'employee-a',
        schemaVersion: 999,
        localRevision: 4,
        collection: { collectionType: 'unknown', name: 'Damaged but recoverable payload', giftSets: [] },
        opaquePayload: { preserved: true, source: 'fixture' },
      });
      tx.objectStore('active-working-drafts').put({
        ownerId: 'employee-a',
        draftId: 'corrupt-draft-a',
        updatedAt: new Date().toISOString(),
      });
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error ?? new Error('Could not seed corrupt draft.'));
    };
  }));

  const libraryAfterQuarantine = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.listHamperDraftLibrary('employee-a');
  });
  expect(libraryAfterQuarantine.drafts.map((draft) => draft.draftId).sort()).toEqual([
    'legacy:employee-a', 'rejected-draft', second.draftId,
  ].sort());
  expect(libraryAfterQuarantine.quarantined).toHaveLength(1);
  expect(libraryAfterQuarantine.quarantined[0]).toMatchObject({
    originalDraftId: 'corrupt-draft-a',
    reason: 'schema-or-domain-validation-failed',
  });
  const quarantined = await page.evaluate(async (quarantineId) => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.getHamperQuarantinedDraft('employee-a', quarantineId);
  }, libraryAfterQuarantine.quarantined[0].quarantineId);
  expect(quarantined?.rawRecord).toMatchObject({
    draftId: 'corrupt-draft-a',
    schemaVersion: 999,
    opaquePayload: { preserved: true, source: 'fixture' },
  });
  const activeAfterQuarantine = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.getActiveHamperWorkingDraft('employee-a');
  });
  expect(activeAfterQuarantine).toBeUndefined();
  const ownerBLibrary = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.listHamperDraftLibrary('employee-b');
  });
  expect(ownerBLibrary).toEqual({ drafts: [], quarantined: [] });

  const invalidRestore = await page.evaluate(async (quarantineId) => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    try {
      await store.restoreHamperQuarantinedDraft('employee-a', quarantineId);
      return 'unexpected-success';
    } catch (error) {
      return String((error as Error).message);
    }
  }, libraryAfterQuarantine.quarantined[0].quarantineId);
  expect(invalidRestore).toContain('chưa tương thích');
  const preservedAfterFailedRestore = await page.evaluate(async (quarantineId) => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.getHamperQuarantinedDraft('employee-a', quarantineId);
  }, libraryAfterQuarantine.quarantined[0].quarantineId);
  expect(preservedAfterFailedRestore?.rawRecord).toMatchObject({ opaquePayload: { preserved: true } });

  const restorable = {
    draftId: 'recoverable-draft',
    ownerId: 'employee-a',
    schemaVersion: 1,
    localRevision: 0,
    baseCollectionId: null,
    baseRemoteRevision: null,
    collection: {
      collectionType: 'display',
      name: 'Bản nháp khôi phục được',
      customer: null,
      giftSets: [{ giftSetId: '66666666-6666-4666-8666-666666666666', name: 'Bộ quà 01', setQuantity: 1, lines: [] }],
    },
    commitIntent: null,
    createdAt: '2026-12-16T10:00:00.000Z',
    updatedAt: '2026-12-16T10:00:00.000Z',
    lastOpenedAt: '2026-12-16T10:00:00.000Z',
  };
  const restorableQuarantineId = '77777777-7777-4777-8777-777777777777';
  await page.evaluate(({ restorable, quarantineId }) => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open('retailos-hamper-feature', 5);
    request.onerror = () => reject(request.error ?? new Error('Could not open quarantine fixture.'));
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('working-draft-quarantine', 'readwrite');
      tx.objectStore('working-draft-quarantine').put({
        quarantineId,
        ownerId: 'employee-a',
        originalDraftId: restorable.draftId,
        capturedAt: new Date().toISOString(),
        reason: 'temporarily-unsupported-schema',
        rawRecord: restorable,
      });
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error ?? new Error('Could not seed restorable quarantine.'));
    };
  }), { restorable, quarantineId: restorableQuarantineId });
  const restored = await page.evaluate(async (quarantineId) => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.restoreHamperQuarantinedDraft('employee-a', quarantineId);
  }, restorableQuarantineId);
  expect(restored).toMatchObject({ draftId: 'recoverable-draft', collection: { name: 'Bản nháp khôi phục được' } });
  const restoredQuarantine = await page.evaluate(async (quarantineId) => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    return store.getHamperQuarantinedDraft('employee-a', quarantineId);
  }, restorableQuarantineId);
  expect(restoredQuarantine).toBeUndefined();

  const contextDraft = await page.evaluate(async () => {
    const store = await import('/src/features/seasonal/hamper/hamperDraftStore.ts');
    const firstGiftSetId = crypto.randomUUID();
    const secondGiftSetId = crypto.randomUUID();
    const draft = await store.createHamperWorkingDraft({
      ownerId: 'employee-a',
      collection: {
        collectionType: 'display',
        name: 'Context persistence test',
        customer: null,
        giftSets: [
          { giftSetId: firstGiftSetId, name: 'First', setQuantity: 1, lines: [] },
          { giftSetId: secondGiftSetId, name: 'Second', setQuantity: 1, lines: [] },
        ],
      },
    });
    const saved = await store.saveHamperWorkingDraft({
      ownerId: 'employee-a',
      draftId: draft.draftId,
      expectedLocalRevision: draft.localRevision,
      collection: draft.collection,
      lastSelectedGiftSetId: secondGiftSetId,
    });
    const contextOnly = await store.updateHamperWorkingDraftContext({
      ownerId: 'employee-a',
      draftId: saved.draftId,
      expectedLocalRevision: saved.localRevision,
      selectedGiftSetId: firstGiftSetId,
    });
    return { saved, contextOnly, firstGiftSetId, secondGiftSetId };
  });
  expect(contextDraft.saved).toMatchObject({
    localRevision: 1,
    lastSelectedGiftSetId: contextDraft.secondGiftSetId,
  });
  expect(contextDraft.contextOnly).toMatchObject({
    localRevision: 1,
    lastSelectedGiftSetId: contextDraft.firstGiftSetId,
  });
});
