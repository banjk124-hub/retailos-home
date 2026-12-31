import type { DisplayCatalogMeta, DisplayWorkingLine } from './displayHamperData';
import type { DisplayContextWorkingState } from './contextWorkingModel';
import type { ContextStockReview } from './contextStockReviewModel';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function optionalUuid(value: string): string | undefined {
  return UUID_PATTERN.test(value) ? value : undefined;
}

export type HamperCommitPayload = {
  customerId: string | null;
  requestedHamperQuantity: number | null;
  budgetPerHamper: number | null;
  giftSets: Array<{
    id?: string;
    name: string;
    physicalQuantity: number;
    budgetOverridePerHamper: number | null;
    sortOrder: number;
    lines: Array<{
      id?: string;
      catalogRowId: string;
      sourceFingerprint: string;
      goldcode: string;
      barcode: string;
      productName: string;
      quantityPerHamper: number;
      appliedUnitPrice: number;
      regularUnitPrice: number | null;
      discountPercentage: number | null;
      rawDisplayPrice: string;
      promotionNote: string | null;
      pricePresentation: DisplayWorkingLine['pricePresentation'];
    }>;
  }>;
  stockEvidence: {
    snapshotReleaseId: string;
    snapshotDate: string;
    snapshotCommitId: string;
    sourceSchemaVersion: string | null;
    sourceProcessorVersion: number;
    sourceRowSetFingerprint: string;
    parserVersion: number;
    processedAt: string;
    projectionFingerprint: string;
    assessments: Array<{
      rowId: string;
      name: string;
      requiredQuantity: number | null;
      availableStock: number | null;
      shortageQuantity: number | null;
      state: ContextStockReview['assessments'][number]['state'];
      snapshotReleaseId: string | null;
      snapshotDate: string | null;
      sourceFingerprint: string;
      snapshotSourceFingerprint: string | null;
      acknowledged: boolean;
      giftSetIds: string[];
    }>;
  };
};

/**
 * Freeze the exact local Context and the exact Seasonal snapshot evidence that
 * the employee reviewed. This payload contains no Customer PII and is stable
 * across an idempotent retry.
 */
export function buildHamperCommitPayload(
  context: DisplayContextWorkingState,
  stockReview: ContextStockReview,
  snapshot: DisplayCatalogMeta,
): HamperCommitPayload {
  if (!context.id.trim() || context.giftSets.length === 0) {
    throw new Error('Context chưa có cấu hình Hamper hợp lệ.');
  }
  const safeNonNegativeInteger = (value: number | null): boolean =>
    value === null || (Number.isSafeInteger(value) && value >= 0);
  if ((context.requestedHamperQuantity !== null
      && (!Number.isSafeInteger(context.requestedHamperQuantity) || context.requestedHamperQuantity <= 0))
    || !safeNonNegativeInteger(context.budgetPerHamper)) {
    throw new Error('Số lượng yêu cầu hoặc ngân sách Context không phải số nguyên an toàn.');
  }
  if (!stockReview.canProceed || stockReview.blockingCount > 0 || stockReview.assessments.length === 0) {
    throw new Error('Cần xử lý hoặc xác nhận đầy đủ ngoại lệ tồn trước khi lưu.');
  }
  if (!snapshot.sourceReleaseId.trim() || !snapshot.sourceSnapshotDate.trim()
    || !snapshot.sourceCommitId.trim() || !snapshot.sourceRowSetFingerprint.trim()
    || !snapshot.processedAt.trim() || !snapshot.projectionFingerprint.trim()
    || !Number.isSafeInteger(snapshot.sourceProcessorVersion) || snapshot.sourceProcessorVersion <= 0
    || !Number.isSafeInteger(snapshot.parserVersion) || snapshot.parserVersion <= 0) {
    throw new Error('Snapshot Seasonal chưa có đủ provenance để xác nhận.');
  }

  return {
    customerId: null,
    requestedHamperQuantity: context.requestedHamperQuantity,
    budgetPerHamper: context.budgetPerHamper,
    giftSets: context.giftSets.map((giftSet, sortOrder) => {
      if (!giftSet.name.trim() || !Number.isSafeInteger(giftSet.physicalQuantity)
        || giftSet.physicalQuantity <= 0 || !safeNonNegativeInteger(giftSet.budgetOverridePerHamper)
        || giftSet.lines.length === 0) {
        throw new Error('Gift Set phải có tên, số lượng và ngân sách hợp lệ cùng ít nhất một Product Line.');
      }
      return {
      ...(optionalUuid(giftSet.id) ? { id: giftSet.id } : {}),
      name: giftSet.name.trim(),
      physicalQuantity: giftSet.physicalQuantity,
      budgetOverridePerHamper: giftSet.budgetOverridePerHamper,
      sortOrder,
      lines: giftSet.lines.map((line) => {
        if (!Number.isSafeInteger(line.quantity) || line.quantity <= 0
          || line.appliedUnitPrice === null || !Number.isSafeInteger(line.appliedUnitPrice)
          || line.appliedUnitPrice < 0 || !line.rowId.trim() || !line.sourceFingerprint.trim()
          || !line.name.trim() || !line.rawDisplayPrice.trim()
          || !safeNonNegativeInteger(line.regularUnitPrice ?? null)
          || (line.regularUnitPrice != null && line.regularUnitPrice < line.appliedUnitPrice)
          || (line.discountPercentage != null && (!Number.isFinite(line.discountPercentage)
            || line.discountPercentage < 0 || line.discountPercentage > 100))) {
          throw new Error('Có Product Line chưa đủ định danh, số lượng, đơn giá an toàn hoặc dữ liệu giá hợp lệ.');
        }
        return {
          ...(optionalUuid(line.committedLineId ?? '') ? { id: line.committedLineId } : {}),
          catalogRowId: line.rowId,
          sourceFingerprint: line.sourceFingerprint,
          goldcode: line.goldcode,
          barcode: line.barcode,
          productName: line.name,
          quantityPerHamper: line.quantity,
          appliedUnitPrice: line.appliedUnitPrice,
          regularUnitPrice: line.regularUnitPrice ?? null,
          discountPercentage: line.discountPercentage ?? null,
          rawDisplayPrice: line.rawDisplayPrice,
          promotionNote: line.promotionNote ?? null,
          pricePresentation: line.pricePresentation ?? 'single',
        };
      }),
    };
    }),
    stockEvidence: {
      snapshotReleaseId: snapshot.sourceReleaseId,
      snapshotDate: snapshot.sourceSnapshotDate,
      snapshotCommitId: snapshot.sourceCommitId,
      sourceSchemaVersion: snapshot.sourceSchemaVersion ?? null,
      sourceProcessorVersion: snapshot.sourceProcessorVersion,
      sourceRowSetFingerprint: snapshot.sourceRowSetFingerprint,
      parserVersion: snapshot.parserVersion,
      processedAt: snapshot.processedAt,
      projectionFingerprint: snapshot.projectionFingerprint,
      assessments: stockReview.assessments.map((entry) => {
        if (!entry.rowId.trim() || !entry.sourceFingerprint.trim()
          || !Number.isSafeInteger(entry.requiredQuantity) || (entry.requiredQuantity ?? 0) <= 0
          || entry.snapshotReleaseId !== snapshot.sourceReleaseId
          || entry.snapshotDate !== snapshot.sourceSnapshotDate
          || entry.state === 'not-attributable'
          || ((entry.state === 'shortage' || entry.state === 'unknown') && !entry.acknowledged)) {
          throw new Error('Stock assessment chưa khớp snapshot hoặc chưa đủ điều kiện xác nhận.');
        }
        return {
          rowId: entry.rowId,
          name: entry.name,
          requiredQuantity: entry.requiredQuantity,
          availableStock: entry.availableStock,
          shortageQuantity: entry.shortageQuantity,
          state: entry.state,
          snapshotReleaseId: entry.snapshotReleaseId,
          snapshotDate: entry.snapshotDate,
          sourceFingerprint: entry.sourceFingerprint,
          snapshotSourceFingerprint: entry.snapshotSourceFingerprint,
          acknowledged: entry.acknowledged,
          giftSetIds: [...entry.giftSetIds],
        };
      }),
    },
  };
}
