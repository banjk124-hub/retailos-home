import type { DisplayProduct, DisplayWorkingLine } from './displayHamperData';

export type CompositionSourceStatus =
  | 'available'
  | 'missing'
  | 'ambiguous'
  | 'changed'
  | 'unverified';

export type CompositionLine = {
  rowId: string;
  name: string;
  goldcode: string;
  barcode: string;
  quantity: number;
  unitPrice: number | null;
  sourceFingerprint: string;
  sourceStatus: CompositionSourceStatus;
  collectionState: DisplayWorkingLine['collectionState'];
};

export type CompositionSummary = {
  lineCount: number;
  itemCount: number;
  total: number | null;
  unresolvedCount: number;
  invalidQuantityCount: number;
};

/**
 * Adapt the persisted Display line without changing its IndexedDB representation.
 * A legacy sourceMissing=true has lost its original cause; never reinterpret it
 * as either "missing" or "ambiguous" unless the latest source proves that cause.
 */
export function adaptDisplayWorkingLine(
  legacy: DisplayWorkingLine,
  latest?: DisplayProduct,
): CompositionLine {
  let sourceStatus: CompositionSourceStatus;

  if (latest?.identityAmbiguous) {
    sourceStatus = 'ambiguous';
  } else if (legacy.sourceChanged) {
    sourceStatus = 'changed';
  } else if (!latest) {
    sourceStatus = legacy.sourceMissing ? 'unverified' : 'missing';
  } else if (latest.sourceFingerprint !== legacy.sourceFingerprint) {
    sourceStatus = 'changed';
  } else {
    sourceStatus = 'available';
  }

  return {
    rowId: legacy.rowId,
    name: latest?.name ?? legacy.name,
    goldcode: latest?.goldcode ?? legacy.goldcode,
    barcode: latest?.barcode ?? legacy.barcode,
    quantity: legacy.quantity,
    unitPrice: latest ? latest.displayPrice.effectiveUnitPrice : legacy.appliedUnitPrice,
    sourceFingerprint: latest?.sourceFingerprint ?? legacy.sourceFingerprint,
    sourceStatus,
    collectionState: legacy.collectionState,
  };
}

export function adaptDisplayWorkingLines(
  lines: readonly DisplayWorkingLine[],
  latestByRowId: ReadonlyMap<string, DisplayProduct> = new Map(),
): CompositionLine[] {
  return lines.map((line) => adaptDisplayWorkingLine(line, latestByRowId.get(line.rowId)));
}

export function summarizeComposition(lines: readonly CompositionLine[]): CompositionSummary {
  const invalidQuantityCount = lines.filter((line) =>
    !Number.isSafeInteger(line.quantity) || line.quantity <= 0,
  ).length;
  const unresolvedCount = lines.filter((line) =>
    line.sourceStatus !== 'available' || line.unitPrice === null
      || !Number.isFinite(line.unitPrice) || line.unitPrice < 0,
  ).length;
  const itemCount = lines.reduce((sum, line) =>
    sum + (Number.isSafeInteger(line.quantity) && line.quantity > 0 ? line.quantity : 0), 0);
  const candidateTotal = lines.length > 0 && unresolvedCount === 0 && invalidQuantityCount === 0
    ? lines.reduce((sum, line) => sum + (line.unitPrice as number) * line.quantity, 0)
    : null;
  const total = candidateTotal !== null && Number.isFinite(candidateTotal) ? candidateTotal : null;

  return { lineCount: lines.length, itemCount, total, unresolvedCount, invalidQuantityCount };
}
