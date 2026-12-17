import { expect, test } from '@playwright/test';

test('HMP-RD-04 coordinates idempotent commit, authoritative cache and local Draft resolution', async ({ page }) => {
  await page.goto('/tests/fixtures/hamper-draft-store.html');
  await expect(page.locator('#ready')).toHaveText('ready');

  const outcome = await page.evaluate(async () => {
    const store: any = (window as any).__hamperDraftStore;
    const coordinator: any = await import('/src/features/seasonal/hamper/hamperCommitCoordinator.ts');
    const draft = await store.create({
      ownerId: 'employee-commit',
      draftId: 'draft-commit-success',
      collection: {
        collectionType: 'display',
        name: 'Coordinator Commit Test',
        customer: null,
        giftSets: [{
          giftSetId: '33333333-3333-4333-8333-333333333333',
          name: 'Gift Set A',
          setQuantity: 2,
          lines: [{
            lineId: '44444444-4444-4444-8444-444444444444',
            goldcode: 'HAM-001',
            barcode: '893000000001',
            quantityPerSet: 3,
            savedItem: {
              id: 'legacy-item-1',
              hamper_id: 'legacy-hamper',
              goldcode: 'HAM-001',
              barcode: '893000000001',
              product_name: 'Test Product',
              image_url: null,
              quantity: 1,
              applied_price: 100000,
              regular_price: 120000,
              promotion_label: 'Promotion',
              raw_display_price: '100.000',
              snapshot_release_id: 'release-test',
              snapshot_date: '2026-12-15',
            },
          }],
        }],
      },
    });

    const calls: any[] = [];
    let snapshot: any;
    const client: any = {
      rpc: async (name: string, args: any) => {
        calls.push({ name, args });
        if (name === 'commit_tet_hamper_collection') {
          const id = '55555555-5555-4555-8555-555555555555';
          const payload = args.p_payload;
          const set = payload.giftSets[0];
          const line = set.lines[0];
          snapshot = {
            id,
            name: payload.name,
            revision: 1,
            status: 'active',
            created_at: '2026-12-15T12:00:00.000Z',
            updated_at: '2026-12-15T12:01:00.000Z',
            collectionType: payload.collectionType,
            customer: payload.customer,
            schemaVersion: 2,
            items: [{
              id: line.lineId,
              hamper_id: id,
              goldcode: line.goldcode,
              barcode: line.barcode,
              product_name: line.productName,
              image_url: line.imageUrl,
              quantity: line.quantityPerSet,
              applied_price: line.appliedPrice,
              regular_price: line.regularPrice,
              promotion_label: line.promotionLabel,
              raw_display_price: line.rawDisplayPrice,
              snapshot_release_id: line.snapshotReleaseId,
              snapshot_date: line.snapshotDate,
            }],
            giftSets: [{
              giftSetId: set.giftSetId,
              name: set.name,
              setQuantity: set.setQuantity,
              sortOrder: set.sortOrder,
              lines: [line],
            }],
          };
          return { data: snapshot, error: null };
        }
        if (name === 'get_tet_hamper_collection') return { data: snapshot, error: null };
        throw new Error('Unexpected RPC ' + name);
      },
    };

    const result = await coordinator.commitHamperWorkingDraft({
      client,
      ownerId: 'employee-commit',
      draftId: draft.draftId,
    });
    const remaining = await store.list('employee-commit');
    return {
      result,
      remainingDrafts: remaining.length,
      calls: calls.map((call) => ({
        name: call.name,
        requestId: call.args.p_request_id,
        expectedRevision: call.args.p_expected_revision,
      })),
    };
  });

  expect(outcome.result).toMatchObject({ status: 'committed', workingSessionRemoved: true });
  expect(outcome.result.collection.schemaVersion).toBe(2);
  expect(outcome.result.collection.giftSets[0].setQuantity).toBe(2);
  expect(outcome.remainingDrafts).toBe(0);
  expect(outcome.calls.map((call: any) => call.name)).toEqual([
    'commit_tet_hamper_collection',
    'get_tet_hamper_collection',
  ]);
  expect(outcome.calls[0].expectedRevision).toBe(0);
  expect(outcome.calls[0].requestId).toMatch(/^[0-9a-f-]{36}$/i);
});

test('HMP-RD-04 retries unknown outcomes with the same request ID and releases only definitive SQL errors', async ({ page }) => {
  await page.goto('/tests/fixtures/hamper-draft-store.html');
  await expect(page.locator('#ready')).toHaveText('ready');

  const result = await page.evaluate(async () => {
    const store: any = (window as any).__hamperDraftStore;
    const coordinator: any = await import('/src/features/seasonal/hamper/hamperCommitCoordinator.ts');
    const draft = await store.create({
      ownerId: 'employee-retry',
      draftId: 'draft-retry',
      collection: {
        collectionType: 'display',
        name: 'Retry Commit',
        customer: null,
        giftSets: [{
          giftSetId: '63333333-3333-4333-8333-333333333333',
          name: 'Set',
          setQuantity: 1,
          lines: [{
            lineId: '64444444-4444-4444-8444-444444444444',
            goldcode: 'HAM-002',
            barcode: '893000000002',
            quantityPerSet: 1,
            savedItem: {
              id: 'legacy-item-2',
              hamper_id: 'legacy-hamper',
              goldcode: 'HAM-002',
              barcode: '893000000002',
              product_name: 'Retry Product',
              image_url: null,
              quantity: 1,
              applied_price: 50000,
              regular_price: null,
              promotion_label: null,
              raw_display_price: '50.000',
              snapshot_release_id: 'release-test',
              snapshot_date: '2026-12-15',
            },
          }],
        }],
      },
    });

    let attempts = 0;
    const requestIds: string[] = [];
    let snapshot: any;
    const client: any = {
      rpc: async (name: string, args: any) => {
        if (name === 'commit_tet_hamper_collection') {
          attempts += 1;
          requestIds.push(args.p_request_id);
          if (attempts === 1) return { data: null, error: { code: 'PGRST000', message: 'network outcome unknown' } };
          const id = '65555555-5555-4555-8555-555555555555';
          const payload = args.p_payload;
          const set = payload.giftSets[0];
          const line = set.lines[0];
          snapshot = {
            id, name: payload.name, revision: 1, status: 'active',
            created_at: '2026-12-15T12:00:00.000Z', updated_at: '2026-12-15T12:02:00.000Z',
            collectionType: payload.collectionType, customer: null, schemaVersion: 2,
            items: [{
              id: line.lineId, hamper_id: id, goldcode: line.goldcode, barcode: line.barcode,
              product_name: line.productName, image_url: line.imageUrl, quantity: line.quantityPerSet,
              applied_price: line.appliedPrice, regular_price: line.regularPrice,
              promotion_label: line.promotionLabel, raw_display_price: line.rawDisplayPrice,
              snapshot_release_id: line.snapshotReleaseId, snapshot_date: line.snapshotDate,
            }],
            giftSets: [{ giftSetId: set.giftSetId, name: set.name, setQuantity: set.setQuantity, sortOrder: set.sortOrder, lines: [line] }],
          };
          return { data: snapshot, error: null };
        }
        if (name === 'get_tet_hamper_collection') return { data: snapshot, error: null };
        throw new Error('Unexpected RPC ' + name);
      },
    };

    let firstError = '';
    try {
      await coordinator.commitHamperWorkingDraft({ client, ownerId: 'employee-retry', draftId: draft.draftId });
    } catch (error) {
      firstError = String((error as Error).message);
    }
    const afterUnknown = await store.getActive('employee-retry');
    const firstIntent = afterUnknown.commitIntent;
    const second = await coordinator.commitHamperWorkingDraft({ client, ownerId: 'employee-retry', draftId: draft.draftId });
    return {
      firstError,
      firstIntent,
      secondStatus: second.status,
      requestIds,
      remaining: (await store.list('employee-retry')).length,
    };
  });

  expect(result.firstError).toContain('network outcome unknown');
  expect(result.firstIntent.outcomeUnknown).toBe(true);
  expect(result.secondStatus).toBe('committed');
  expect(result.requestIds).toHaveLength(2);
  expect(result.requestIds[0]).toBe(result.requestIds[1]);
  expect(result.remaining).toBe(0);
});


test('HMP-RA-03C persists the server receipt before readback and resumes without a second mutation', async ({ page }) => {
  await page.goto('/tests/fixtures/hamper-draft-store.html');
  await expect(page.locator('#ready')).toHaveText('ready');

  const result = await page.evaluate(async () => {
    const store: any = (window as any).__hamperDraftStore;
    const coordinator: any = await import('/src/features/seasonal/hamper/hamperCommitCoordinator.ts');
    const draft = await store.create({
      ownerId: 'employee-receipt',
      draftId: 'working-session-receipt',
      collection: {
        collectionType: 'display',
        name: 'Receipt Recovery',
        customer: null,
        giftSets: [{
          giftSetId: '73333333-3333-4333-8333-333333333333',
          name: 'Set',
          setQuantity: 1,
          lines: [{
            lineId: '74444444-4444-4444-8444-444444444444',
            goldcode: 'HAM-003',
            barcode: '893000000003',
            quantityPerSet: 2,
            savedItem: {
              id: 'legacy-item-3',
              hamper_id: '',
              goldcode: 'HAM-003',
              barcode: '893000000003',
              product_name: 'Receipt Product',
              image_url: null,
              quantity: 2,
              applied_price: 75000,
              regular_price: null,
              promotion_label: null,
              raw_display_price: '75.000',
              snapshot_release_id: 'release-test',
              snapshot_date: '2026-12-15',
            },
          }],
        }],
      },
    });

    let mutationCalls = 0;
    let readCalls = 0;
    let snapshot: any;
    const client: any = {
      rpc: async (name: string, args: any) => {
        if (name === 'commit_tet_hamper_collection') {
          mutationCalls += 1;
          const id = '75555555-5555-4555-8555-555555555555';
          const payload = args.p_payload;
          const set = payload.giftSets[0];
          const line = set.lines[0];
          snapshot = {
            id, name: payload.name, revision: 1, status: 'active',
            created_at: '2026-12-15T12:00:00.000Z', updated_at: '2026-12-15T12:03:00.000Z',
            collectionType: payload.collectionType, customer: null, schemaVersion: 2,
            items: [{
              id: line.lineId, hamper_id: id, goldcode: line.goldcode, barcode: line.barcode,
              product_name: line.productName, image_url: line.imageUrl, quantity: line.quantityPerSet,
              applied_price: line.appliedPrice, regular_price: line.regularPrice,
              promotion_label: line.promotionLabel, raw_display_price: line.rawDisplayPrice,
              snapshot_release_id: line.snapshotReleaseId, snapshot_date: line.snapshotDate,
            }],
            giftSets: [{
              giftSetId: set.giftSetId, name: set.name, setQuantity: set.setQuantity,
              sortOrder: set.sortOrder, lines: [line],
            }],
          };
          return { data: snapshot, error: null };
        }
        if (name === 'get_tet_hamper_collection') {
          readCalls += 1;
          if (readCalls === 1) return { data: null, error: { code: 'PGRST000', message: 'readback temporarily unavailable' } };
          return { data: snapshot, error: null };
        }
        throw new Error('Unexpected RPC ' + name);
      },
    };

    let firstError = '';
    try {
      await coordinator.commitHamperWorkingDraft({ client, ownerId: 'employee-receipt', draftId: draft.draftId });
    } catch (error) {
      firstError = String((error as Error).message);
    }
    const afterFirst = (await store.list('employee-receipt'))[0];
    const receiptAfterFirst = afterFirst.commitIntent?.receipt ?? null;
    const second = await coordinator.commitHamperWorkingDraft({ client, ownerId: 'employee-receipt', draftId: draft.draftId });
    return {
      firstError,
      receiptAfterFirst,
      secondStatus: second.status,
      mutationCalls,
      readCalls,
      remaining: (await store.list('employee-receipt')).length,
    };
  });

  expect(result.firstError).toContain('readback temporarily unavailable');
  expect(result.receiptAfterFirst).toMatchObject({
    collectionId: '75555555-5555-4555-8555-555555555555',
    committedRevision: 1,
    status: 'active',
  });
  expect(result.secondStatus).toBe('committed');
  expect(result.mutationCalls).toBe(1);
  expect(result.readCalls).toBe(2);
  expect(result.remaining).toBe(0);
});
