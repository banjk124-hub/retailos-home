import type { SupabaseClient } from '@supabase/supabase-js';
import {
  commitHamperSharedDetail,
  upsertHamperSharedSummary,
  HAMPER_SHARED_CACHE_SCOPE,
  type HamperSharedSummary,
} from './hamperLocalStore';
import {
  abandonWorkingSession,
  checkpointWorkingSession,
  getWorkingSession,
  persistWorkingCommitRecovery,
  rejectWorkingCommitIntent,
  resolveWorkingCommitIntent,
  type WorkingCollection,
  type WorkingCommitReceipt,
  type WorkingSessionRecord,
} from './hamperWorkingSession';
import {
  commitSavedHamperCollection,
  getSavedHamperCollection,
  type HamperCollectionCommitPayload,
  type HamperCollectionSnapshot,
} from './hamperRepository';

export type WorkingSessionCommitOutcome = {
  status: 'committed' | 'superseded';
  collection: HamperCollectionSnapshot;
  workingSessionRemoved: boolean;
};

/** Kept for old callers during route cutover; the result now describes Working Session cleanup. */
export type HamperDraftCommitOutcome = WorkingSessionCommitOutcome;

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(stableStringify).join(',') + ']';
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return '{' + Object.keys(record).sort().map((key) =>
      JSON.stringify(key) + ':' + stableStringify(record[key])
    ).join(',') + '}';
  }
  return JSON.stringify(value) ?? 'null';
}

async function fingerprintPayload(payload: HamperCollectionCommitPayload): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(stableStringify(payload)));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function buildCommitPayload(collection: WorkingCollection): HamperCollectionCommitPayload {
  if (collection.collectionType === 'customer' && !collection.customer) {
    throw new Error('Customer Collection cần đủ thông tin khách hàng trước khi xác nhận.');
  }
  if (!collection.giftSets.length || collection.giftSets.some((set) => !set.lines.length)) {
    throw new Error('Mỗi Collection cần ít nhất một Gift Set và mỗi Gift Set cần Product Line trước khi xác nhận.');
  }
  return {
    collectionType: collection.collectionType,
    name: collection.name,
    customer: collection.collectionType === 'customer' ? collection.customer : null,
    giftSets: collection.giftSets.map((set, sortOrder) => ({
      giftSetId: set.giftSetId,
      name: set.name,
      setQuantity: set.setQuantity,
      sortOrder,
      lines: set.lines.map((line) => {
        const saved = line.savedItem;
        if (!saved) throw new Error('Product Line ' + line.lineId + ' chưa có snapshot giá và nguồn dữ liệu.');
        return {
          lineId: line.lineId,
          catalogRowId: line.catalogRowId ?? null,
          catalogIdentityMode: line.catalogIdentityMode ?? null,
          goldcode: line.goldcode,
          barcode: line.barcode,
          productName: saved.product_name,
          imageUrl: saved.image_url,
          quantityPerSet: line.quantityPerSet,
          appliedPrice: saved.applied_price,
          regularPrice: saved.regular_price,
          promotionLabel: saved.promotion_label,
          rawDisplayPrice: saved.raw_display_price,
          snapshotReleaseId: saved.snapshot_release_id,
          snapshotDate: saved.snapshot_date,
        };
      }),
    })),
  };
}

function validateReceipt(
  receipt: WorkingCommitReceipt,
  intent: NonNullable<WorkingSessionRecord['commitIntent']>,
): void {
  if (receipt.requestId !== intent.requestId ||
      receipt.payloadFingerprint !== intent.payloadFingerprint ||
      receipt.committedRevision !== intent.expectedRemoteRevision + 1 ||
      (intent.collectionId !== null && receipt.collectionId !== intent.collectionId) ||
      receipt.status !== 'active') {
    throw new Error('Commit Receipt không khớp với Commit Intent đã đóng băng.');
  }
}

const DEFINITIVE_SQL_STATES = new Set([
  '22023', '22P02', '22003', '23502', '23503', '23505', '23514',
  '40001', '42501', 'P0002', '55000',
]);

/**
 * Working Session → immutable Commit Intent → idempotent RPC → durable Commit Receipt
 * → authoritative read → Replicated Cache → local cleanup.
 *
 * A timeout or ambiguous gateway error retains the exact frozen payload and request ID.
 * A stored receipt skips the mutation RPC and resumes from authoritative reconciliation.
 */
export async function commitHamperWorkingSession(input: {
  client: SupabaseClient;
  ownerId: string;
  workingSessionId: string;
}): Promise<WorkingSessionCommitOutcome> {
  const current = await getWorkingSession(input.ownerId, input.workingSessionId);
  if (!current) throw new Error('Không tìm thấy công việc chưa xác nhận của nhân viên hiện tại.');

  const collectionId = current.baseCollectionId;
  const expectedRemoteRevision = current.baseRemoteRevision ?? 0;
  if ((collectionId === null && expectedRemoteRevision !== 0) ||
      (collectionId !== null && expectedRemoteRevision < 1)) {
    throw new Error('Working Session base Collection/revision không hợp lệ.');
  }

  let payload: HamperCollectionCommitPayload;
  if (current.commitIntent?.frozenPayload !== undefined) {
    payload = current.commitIntent.frozenPayload as HamperCollectionCommitPayload;
  } else {
    // Upgrade an older v5 intent in place. Do not change the persisted request ID.
    payload = buildCommitPayload(current.collection);
  }
  const payloadFingerprint = await fingerprintPayload(payload);

  if (current.commitIntent) {
    const intent = current.commitIntent;
    if (intent.payloadFingerprint !== payloadFingerprint ||
        intent.collectionId !== collectionId ||
        intent.expectedRemoteRevision !== expectedRemoteRevision) {
      throw new Error('Công việc có Commit Intent khác. Phải đối chiếu đúng giao dịch cũ trước khi chỉnh sửa.');
    }
  }

  let requestId: string;
  if (current.commitIntent) {
    requestId = current.commitIntent.requestId;
    if (current.commitIntent.frozenPayload === undefined) {
      await persistWorkingCommitRecovery({
        ownerId: input.ownerId,
        workingSessionId: input.workingSessionId,
        requestId,
        payloadFingerprint,
        frozenPayload: payload,
      });
    }
  } else {
    requestId = crypto.randomUUID();
    await checkpointWorkingSession({
      ownerId: input.ownerId,
      workingSessionId: input.workingSessionId,
      expectedLocalRevision: current.localRevision,
      collection: current.collection,
      lastSelectedGiftSetId: current.lastSelectedGiftSetId,
      commitIntent: {
        requestId,
        collectionId,
        expectedRemoteRevision,
        payloadFingerprint,
        createdAt: new Date().toISOString(),
        outcomeUnknown: true,
        frozenPayload: payload,
      },
    });
  }

  const persisted = await getWorkingSession(input.ownerId, input.workingSessionId);
  if (!persisted?.commitIntent || persisted.commitIntent.requestId !== requestId ||
      persisted.commitIntent.payloadFingerprint !== payloadFingerprint ||
      persisted.commitIntent.frozenPayload === undefined) {
    throw new Error('Commit Intent và payload đóng băng chưa được xác minh bền vững; chưa gửi RPC.');
  }

  const intent = persisted.commitIntent;
  const frozenPayload = intent.frozenPayload as HamperCollectionCommitPayload;
  if (await fingerprintPayload(frozenPayload) !== intent.payloadFingerprint) {
    throw new Error('Payload đóng băng bị thay đổi; giữ nguyên Working Session để điều tra.');
  }

  let receipt = intent.receipt;
  if (receipt) {
    validateReceipt(receipt, intent);
  } else {
    let committed: HamperCollectionSnapshot;
    try {
      committed = await commitSavedHamperCollection(input.client, {
        p_collection_id: intent.collectionId,
        p_expected_revision: intent.expectedRemoteRevision,
        p_request_id: intent.requestId,
        p_payload: frozenPayload,
      });
    } catch (error) {
      const sqlState = (error as { code?: unknown } | null)?.code;
      if (typeof sqlState === 'string' && DEFINITIVE_SQL_STATES.has(sqlState)) {
        try {
          await rejectWorkingCommitIntent({
            ownerId: input.ownerId,
            workingSessionId: input.workingSessionId,
            requestId,
            sqlState,
          });
        } catch {
          // Preserve the unresolved durable intent if its local release cannot be verified.
        }
      }
      // No generic PGRST/gateway/network code is considered proof of rollback.
      throw error;
    }

    if (!committed || typeof committed.id !== 'string' ||
        committed.status !== 'active' ||
        committed.revision !== intent.expectedRemoteRevision + 1) {
      throw new Error('Commit response không khớp revision dự kiến; giữ intent để đối chiếu.');
    }

    receipt = {
      requestId,
      collectionId: committed.id,
      committedRevision: committed.revision,
      payloadFingerprint: intent.payloadFingerprint,
      receivedAt: new Date().toISOString(),
      status: committed.status,
    };
    // Persist receipt before readback/cache/cleanup. A failure here retries same request ID.
    await persistWorkingCommitRecovery({
      ownerId: input.ownerId,
      workingSessionId: input.workingSessionId,
      requestId,
      payloadFingerprint: intent.payloadFingerprint,
      receipt,
    });
  }

  const authoritative = await getSavedHamperCollection(input.client, receipt.collectionId);
  if (!authoritative || authoritative.revision < receipt.committedRevision) {
    throw new Error('Đã lưu Commit Receipt nhưng chưa đọc được authoritative Collection. Công việc vẫn có thể khôi phục.');
  }

  const summary: HamperSharedSummary = {
    id: authoritative.id,
    name: authoritative.name,
    revision: authoritative.revision,
    status: authoritative.status,
    created_at: authoritative.created_at,
    updated_at: authoritative.updated_at,
    itemCount: authoritative.items.length,
  };
  if (authoritative.status === 'active') {
    await commitHamperSharedDetail(HAMPER_SHARED_CACHE_SCOPE, authoritative);
  }
  const eventTimestamp = Date.parse(authoritative.updated_at);
  const eventAt = Number.isFinite(eventTimestamp)
    ? Math.max(0, Math.min(Date.now(), eventTimestamp) - 3_000)
    : undefined;
  await upsertHamperSharedSummary(HAMPER_SHARED_CACHE_SCOPE, summary, eventAt);

  await resolveWorkingCommitIntent({
    ownerId: input.ownerId,
    workingSessionId: input.workingSessionId,
    requestId,
    collectionId: receipt.collectionId,
    committedRevision: receipt.committedRevision,
  });

  if (authoritative.status === 'active' && authoritative.revision === receipt.committedRevision) {
    try {
      await abandonWorkingSession(input.ownerId, input.workingSessionId);
      return { status: 'committed', collection: authoritative, workingSessionRemoved: true };
    } catch {
      return { status: 'committed', collection: authoritative, workingSessionRemoved: false };
    }
  }

  return { status: 'superseded', collection: authoritative, workingSessionRemoved: false };
}

/** Compatibility entry point for callers not yet migrated to the Working Session ID name. */
export async function commitHamperWorkingDraft(input: {
  client: SupabaseClient;
  ownerId: string;
  draftId: string;
}): Promise<WorkingSessionCommitOutcome> {
  return commitHamperWorkingSession({
    client: input.client,
    ownerId: input.ownerId,
    workingSessionId: input.draftId,
  });
}
