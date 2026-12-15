import type { SupabaseClient } from '@supabase/supabase-js';
import {
  commitHamperSharedDetail,
  upsertHamperSharedSummary,
  HAMPER_SHARED_CACHE_SCOPE,
  type HamperSharedSummary,
} from './hamperLocalStore';
import {
  deleteHamperWorkingDraft,
  getHamperWorkingDraft,
  rejectHamperWorkingDraftCommitIntent,
  resolveHamperWorkingDraftCommitIntent,
  saveHamperWorkingDraft,
} from './hamperDraftStore';
import {
  commitSavedHamperCollection,
  getSavedHamperCollection,
  type HamperCollectionCommitPayload,
  type HamperCollectionSnapshot,
} from './hamperRepository';

export type HamperDraftCommitOutcome = {
  status: 'committed' | 'superseded';
  collection: HamperCollectionSnapshot;
  draftDeleted: boolean;
};

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return \`[\${value.map(stableStringify).join(',')}]\`;
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return \`{\${Object.keys(record).sort().map((key) => \`\${JSON.stringify(key)}:\${stableStringify(record[key])}\`).join(',')}}\`;
  }
  return JSON.stringify(value) ?? 'null';
}

async function fingerprintPayload(payload: HamperCollectionCommitPayload): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(stableStringify(payload)));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function buildCommitPayload(collection: {
  collectionType: 'display' | 'customer';
  name: string;
  customer: { customerName: string; customerPhone: string; plannedSetCount: number; budgetPerSet: number } | null;
  giftSets: Array<{
    giftSetId: string;
    name: string;
    setQuantity: number;
    lines: Array<{
      lineId: string;
      goldcode: string;
      barcode: string;
      catalogRowId?: string;
      catalogIdentityMode?: 'goldcode' | 'goldcode-barcode' | 'legacy-barcode';
      quantityPerSet: number;
      savedItem?: {
        product_name: string;
        image_url: string | null;
        applied_price: number;
        regular_price: number | null;
        promotion_label: string | null;
        raw_display_price: string;
        snapshot_release_id: string;
        snapshot_date: string;
      };
    }>;
  }>;
}): HamperCollectionCommitPayload {
  if (collection.collectionType === 'customer' && !collection.customer) {
    throw new Error('Customer Collection cần đủ thông tin khách hàng trước khi commit.');
  }
  if (!collection.giftSets.length || collection.giftSets.some((set) => !set.lines.length)) {
    throw new Error('Mỗi Collection phải có ít nhất một Gift Set và mỗi Gift Set phải có Product Line.');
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
        if (!saved) throw new Error(\`Product Line \${line.lineId} chưa có snapshot giá và nguồn dữ liệu.\`);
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

/**
 * Coordinates the local Draft intent, idempotent server commit, authoritative read,
 * Replicated Cache commit and local Draft resolution. A transport-unknown outcome keeps
 * the exact intent so retry reuses the same request ID and payload.
 */
export async function commitHamperWorkingDraft(input: {
  client: SupabaseClient;
  ownerId: string;
  draftId: string;
}): Promise<HamperDraftCommitOutcome> {
  const current = await getHamperWorkingDraft(input.ownerId, input.draftId);
  if (!current) throw new Error('Không tìm thấy Working Draft của nhân viên hiện tại.');

  const payload = buildCommitPayload(current.collection);
  const payloadFingerprint = await fingerprintPayload(payload);
  const collectionId = current.baseCollectionId;
  const expectedRemoteRevision = current.baseRemoteRevision ?? 0;
  if ((collectionId === null && expectedRemoteRevision !== 0) ||
      (collectionId !== null && expectedRemoteRevision < 1)) {
    throw new Error('Draft base Collection/revision không hợp lệ.');
  }

  let requestId: string;
  if (current.commitIntent) {
    const intent = current.commitIntent;
    if (intent.payloadFingerprint !== payloadFingerprint ||
        intent.collectionId !== collectionId ||
        intent.expectedRemoteRevision !== expectedRemoteRevision) {
      throw new Error('Draft có Commit Intent khác. Phải đối chiếu giao dịch cũ trước khi thay đổi payload.');
    }
    requestId = intent.requestId;
  } else {
    requestId = crypto.randomUUID();
    await saveHamperWorkingDraft({
      ownerId: input.ownerId,
      draftId: input.draftId,
      expectedLocalRevision: current.localRevision,
      collection: current.collection,
      commitIntent: {
        requestId,
        collectionId,
        expectedRemoteRevision,
        payloadFingerprint,
        createdAt: new Date().toISOString(),
        outcomeUnknown: true,
      },
    });
  }

  let committed: HamperCollectionSnapshot;
  try {
    committed = await commitSavedHamperCollection(input.client, {
      p_collection_id: collectionId,
      p_expected_revision: expectedRemoteRevision,
      p_request_id: requestId,
      p_payload: payload,
    });
  } catch (error) {
    const sqlState = (error as { code?: unknown } | null)?.code;
    if (typeof sqlState === 'string' && /^[0-9A-Z]{5}$/.test(sqlState)) {
      await rejectHamperWorkingDraftCommitIntent({
        ownerId: input.ownerId,
        draftId: input.draftId,
        requestId,
        sqlState,
      });
    }
    throw error;
  }

  if (committed.status !== 'active' || committed.revision !== expectedRemoteRevision + 1) {
    throw new Error('Commit response does not match the expected Collection revision.');
  }

  const authoritative = await getSavedHamperCollection(input.client, committed.id);
  if (!authoritative || authoritative.revision < committed.revision) {
    throw new Error('Commit đã được máy chủ xác nhận nhưng chưa đọc lại được authoritative Collection. Draft được giữ để retry.');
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
  const eventAt = Number.isFinite(eventTimestamp) ? Math.max(0, Math.min(Date.now(), eventTimestamp) - 3_000) : undefined;
  await upsertHamperSharedSummary(HAMPER_SHARED_CACHE_SCOPE, summary, eventAt);

  await resolveHamperWorkingDraftCommitIntent({
    ownerId: input.ownerId,
    draftId: input.draftId,
    requestId,
    collectionId: committed.id,
    committedRevision: committed.revision,
  });

  if (authoritative.status === 'active' && authoritative.revision === committed.revision) {
    try {
      await deleteHamperWorkingDraft(input.ownerId, input.draftId);
      return { status: 'committed', collection: authoritative, draftDeleted: true };
    } catch {
      return { status: 'committed', collection: authoritative, draftDeleted: false };
    }
  }

  return { status: 'superseded', collection: authoritative, draftDeleted: false };
}
