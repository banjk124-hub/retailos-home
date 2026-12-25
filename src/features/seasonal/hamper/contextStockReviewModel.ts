import type { ProductDemandProjection } from './contextReviewModel';

export type ContextStockSnapshotRow = {
  rowId: string;
  sourceFingerprint: string;
  stock: number | null;
};

export type ContextStockSnapshot = {
  releaseId: string;
  snapshotDate: string;
  rows: readonly ContextStockSnapshotRow[];
};

export type ContextStockAcknowledgement = {
  /** Exact key emitted by assessContextStock; stale acknowledgements never match. */
  assessmentKey: string;
};

export type ContextStockState = 'sufficient' | 'shortage' | 'unknown' | 'not-attributable';

export type ContextStockAssessment = {
  rowId: string;
  name: string;
  requiredQuantity: number | null;
  availableStock: number | null;
  shortageQuantity: number | null;
  state: ContextStockState;
  snapshotReleaseId: string | null;
  snapshotDate: string | null;
  sourceFingerprint: string;
  snapshotSourceFingerprint: string | null;
  assessmentKey: string | null;
  acknowledgeable: boolean;
  acknowledged: boolean;
  giftSetIds: string[];
};

export type ContextStockReview = {
  assessments: ContextStockAssessment[];
  acknowledgementRequiredCount: number;
  acknowledgementMissingCount: number;
  blockingCount: number;
  canProceed: boolean;
};

function validSnapshot(snapshot: ContextStockSnapshot | null | undefined): snapshot is ContextStockSnapshot {
  return Boolean(snapshot
    && typeof snapshot.releaseId === 'string' && snapshot.releaseId.trim()
    && typeof snapshot.snapshotDate === 'string' && snapshot.snapshotDate.trim()
    && Array.isArray(snapshot.rows));
}

function normalizeObservedStockForKey(stock: unknown): number | string | null {
  if (stock === null) return null;
  if (typeof stock === 'number') return Number.isFinite(stock) ? stock : 'non-finite:' + String(stock);
  return 'invalid-type:' + typeof stock;
}

function makeAssessmentKey(input: {
  rowId: string;
  expectedSourceFingerprint: string;
  snapshotSourceFingerprint: string | null;
  releaseId: string;
  snapshotDate: string;
  requiredQuantity: number;
  observedStock: number | string | null;
  state: 'shortage' | 'unknown';
}): string {
  return JSON.stringify([
    input.rowId,
    input.expectedSourceFingerprint,
    input.snapshotSourceFingerprint,
    input.releaseId,
    input.snapshotDate,
    input.requiredQuantity,
    input.observedStock,
    input.state,
  ]);
}

/**
 * Evaluate aggregate demand against one exact Seasonal snapshot.
 * Selection-time stock is deliberately absent from this contract.
 */
export function assessContextStock(
  demand: readonly ProductDemandProjection[],
  snapshot: ContextStockSnapshot | null | undefined,
  acknowledgements: readonly ContextStockAcknowledgement[] = [],
): ContextStockReview {
  const snapshotValid = validSnapshot(snapshot);
  const rowsById = new Map<string, ContextStockSnapshotRow>();
  const duplicateRowIds = new Set<string>();
  if (snapshotValid) {
    for (const row of snapshot.rows) {
      if (typeof row.rowId !== 'string' || !row.rowId.trim()) continue;
      if (rowsById.has(row.rowId)) {
        duplicateRowIds.add(row.rowId);
        continue;
      }
      rowsById.set(row.rowId, row);
    }
  }
  const accepted = new Set(acknowledgements.map((entry) => entry.assessmentKey));
  const assessments: ContextStockAssessment[] = demand.map((item) => {
    const base = {
      rowId: item.rowId,
      name: item.name,
      requiredQuantity: item.requiredQuantity,
      availableStock: null as number | null,
      shortageQuantity: null as number | null,
      snapshotReleaseId: snapshotValid ? snapshot.releaseId : null,
      snapshotDate: snapshotValid ? snapshot.snapshotDate : null,
      sourceFingerprint: item.sourceFingerprint,
      snapshotSourceFingerprint: null as string | null,
      assessmentKey: null as string | null,
      acknowledgeable: false,
      acknowledged: false,
      giftSetIds: [...item.giftSetIds],
    };
    if (!item.sourceResolved || item.identityConflict || duplicateRowIds.has(item.rowId)
      || typeof item.sourceFingerprint !== 'string' || !item.sourceFingerprint.trim()
      || !Number.isSafeInteger(item.requiredQuantity) || (item.requiredQuantity ?? 0) <= 0) {
      return { ...base, state: 'not-attributable' as const };
    }
    if (!snapshotValid) return { ...base, state: 'unknown' as const };
    const sourceRow = rowsById.get(item.rowId);
    if (!sourceRow) {
      const key = makeAssessmentKey({
        rowId: item.rowId,
        expectedSourceFingerprint: item.sourceFingerprint,
        snapshotSourceFingerprint: null,
        releaseId: snapshot.releaseId,
        snapshotDate: snapshot.snapshotDate,
        requiredQuantity: item.requiredQuantity!,
        observedStock: null,
        state: 'unknown',
      });
      return { ...base, state: 'unknown' as const, assessmentKey: key, acknowledgeable: true, acknowledged: accepted.has(key) };
    }
    const observedFingerprint = typeof sourceRow.sourceFingerprint === 'string'
      ? sourceRow.sourceFingerprint
      : '';
    if (!observedFingerprint.trim()) {
      return { ...base, state: 'not-attributable' as const };
    }
    const observedStockKey = normalizeObservedStockForKey(sourceRow.stock);
    if (observedFingerprint !== item.sourceFingerprint) {
      const key = makeAssessmentKey({
        rowId: item.rowId,
        expectedSourceFingerprint: item.sourceFingerprint,
        snapshotSourceFingerprint: observedFingerprint,
        releaseId: snapshot.releaseId,
        snapshotDate: snapshot.snapshotDate,
        requiredQuantity: item.requiredQuantity!,
        observedStock: observedStockKey,
        state: 'unknown',
      });
      return {
        ...base,
        snapshotSourceFingerprint: observedFingerprint,
        availableStock: sourceRow.stock,
        state: 'unknown' as const,
        assessmentKey: key,
        acknowledgeable: true,
        acknowledged: accepted.has(key),
      };
    }
    const stock = sourceRow.stock;
    if (!Number.isSafeInteger(stock) || (stock ?? -1) < 0) {
      const key = makeAssessmentKey({
        rowId: item.rowId,
        expectedSourceFingerprint: item.sourceFingerprint,
        snapshotSourceFingerprint: observedFingerprint,
        releaseId: snapshot.releaseId,
        snapshotDate: snapshot.snapshotDate,
        requiredQuantity: item.requiredQuantity!,
        observedStock: observedStockKey,
        state: 'unknown',
      });
      return {
        ...base,
        snapshotSourceFingerprint: observedFingerprint,
        availableStock: stock,
        state: 'unknown' as const,
        assessmentKey: key,
        acknowledgeable: true,
        acknowledged: accepted.has(key),
      };
    }
    if (stock! >= item.requiredQuantity!) {
      return { ...base, snapshotSourceFingerprint: observedFingerprint, availableStock: stock, state: 'sufficient' as const };
    }
    const key = makeAssessmentKey({
      rowId: item.rowId,
      expectedSourceFingerprint: item.sourceFingerprint,
      snapshotSourceFingerprint: observedFingerprint,
      releaseId: snapshot.releaseId,
      snapshotDate: snapshot.snapshotDate,
      requiredQuantity: item.requiredQuantity!,
      observedStock: stock,
      state: 'shortage',
    });
    return {
      ...base,
      availableStock: stock,
      snapshotSourceFingerprint: observedFingerprint,
      shortageQuantity: item.requiredQuantity! - stock!,
      state: 'shortage' as const,
      assessmentKey: key,
      acknowledgeable: true,
      acknowledged: accepted.has(key),
    };
  });
  const acknowledgementRequiredCount = assessments.filter((entry) => entry.acknowledgeable).length;
  const acknowledgementMissingCount = assessments.filter((entry) => entry.acknowledgeable && !entry.acknowledged).length;
  const unassessableCount = assessments.filter((entry) => entry.state === 'unknown' && !entry.acknowledgeable).length;
  const blockingCount = acknowledgementMissingCount + unassessableCount
    + assessments.filter((entry) => entry.state === 'not-attributable').length;
  return {
    assessments,
    acknowledgementRequiredCount,
    acknowledgementMissingCount,
    blockingCount,
    canProceed: blockingCount === 0 && assessments.length > 0,
  };
}
