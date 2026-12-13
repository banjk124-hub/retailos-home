import type { SeasonalProductRow } from '../data/seasonalCatalogCache';
import { toHamperProduct, type HamperProduct } from './hamperPricing';

export type HamperSnapshotChangedField =
  | 'price'
  | 'stock'
  | 'product-info'
  | 'identity'
  | 'source-metadata'
  | 'processor'
  | 'row-order';

export type HamperSnapshotDiffSummary = {
  totalRows: number;
  unchangedRows: number;
  updatedRows: number;
  priceChangedRows: number;
  stockChangedRows: number;
  productInfoChangedRows: number;
  identityChangedRows: number;
  sourceMetadataChangedRows: number;
  processorRebuildRows: number;
  orderOnlyRows: number;
  addedRows: number;
  removedRows: number;
  unknownPreviousRows: number;
  unknownCurrentRows: number;
  processedRows: number;
};

export type HamperSnapshotDiffChange = {
  kind: 'unchanged' | 'updated' | 'added' | 'removed' | 'unknown';
  side?: 'previous' | 'current';
  rowId: string;
  goldcode: string;
  barcode: string;
  fields?: HamperSnapshotChangedField[];
  reason?: 'ambiguous-row-identity' | 'barcode-changed-or-row-multiplicity-changed';
};

export type HamperSnapshotDiffResult = {
  products: HamperProduct[];
  summary: HamperSnapshotDiffSummary;
  changes: HamperSnapshotDiffChange[];
};

export type StoredHamperSnapshotIdentity = {
  releaseId: string;
  snapshotDate: string;
  sourceCachedAt?: string;
  sourceCommitId?: string;
  sourceSchemaVersion?: string;
  sourceDatasetId?: string;
  sourceDerivedSchemaVersion?: number;
  sourceDerivedProcessorVersion?: number;
  processorVersion?: number;
};

export type IncomingHamperSnapshotIdentity = {
  datasetId: string;
  releaseId: string;
  snapshotDate: string;
  sourceCachedAt: string;
  sourceCommitId: string;
  sourceSchemaVersion?: string;
  schemaVersion: number;
  processorVersion: number;
};

/** Compare every source and processor version; a matching release/date alone is insufficient. */
export function hasSameHamperSnapshotIdentity(
  current: StoredHamperSnapshotIdentity | undefined,
  incoming: IncomingHamperSnapshotIdentity,
  hamperProcessorVersion: number,
): boolean {
  return Boolean(current &&
    current.releaseId === incoming.releaseId &&
    current.snapshotDate === incoming.snapshotDate &&
    current.sourceCachedAt === incoming.sourceCachedAt &&
    current.sourceCommitId === incoming.sourceCommitId &&
    current.sourceSchemaVersion === incoming.sourceSchemaVersion &&
    current.sourceDatasetId === incoming.datasetId &&
    current.sourceDerivedSchemaVersion === incoming.schemaVersion &&
    current.sourceDerivedProcessorVersion === incoming.processorVersion &&
    current.processorVersion === hamperProcessorVersion);
}

function groupByGoldcode<T extends { goldcode: string }>(rows: readonly T[]): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const group = groups.get(row.goldcode) ?? [];
    group.push(row);
    groups.set(row.goldcode, group);
  }
  return groups;
}

function isSafeUniqueBarcode<T extends { barcode: string }>(
  row: T & { catalogIdentityAmbiguous?: boolean; identityAmbiguous?: boolean },
  group: readonly T[],
): boolean {
  if (!row.barcode || row.catalogIdentityAmbiguous === true || row.identityAmbiguous === true) return false;
  return group.filter((candidate) => candidate.barcode === row.barcode).length === 1;
}

function changedFields(previous: HamperProduct, next: SeasonalProductRow): HamperSnapshotChangedField[] {
  const fields: HamperSnapshotChangedField[] = [];
  if (previous.displayPriceRaw !== next.displayPriceRaw || previous.sourceRegularPriceRaw !== String(next.sourceColumns[5] ?? '')) fields.push('price');
  if (previous.stock !== next.stock || previous.stockRaw !== next.stockRaw) fields.push('stock');
  if (previous.source !== next.source || previous.name !== next.name ||
      previous.barcode !== next.barcode || previous.imageUrl !== next.imageUrl) {
    fields.push('product-info');
  }
  if (previous.catalogRowId !== next.rowId ||
      previous.catalogIdentityMode !== next.identityMode ||
      previous.catalogIdentityAmbiguous !== next.identityAmbiguous) {
    fields.push('identity');
  }
  if (previous.sourceRowNumber !== next.sourceRowNumber) fields.push('row-order');
  const nextMetadataFingerprint = JSON.stringify([
    next.sourceColumns[6], next.sourceColumns[7], next.sourceColumns[9],
  ]);
  if (previous.sourceMetadataFingerprint !== nextMetadataFingerprint ||
      (previous.sourceColumnsFingerprint !== JSON.stringify(next.sourceColumns) && fields.length === 0)) {
    fields.push('source-metadata');
  }
  return fields;
}

/**
 * Reconcile one new Seasonal snapshot against the current Hamper projection.
 *
 * A sole GOLDCODE row is matched by GOLDCODE, so its BARCODE may change safely.
 * When a GOLDCODE has multiple rows, only an exact, unique GOLDCODE+BARCODE pair
 * can be matched. Unmatched rows inside a still-present group are unknown rather
 * than guessed as added/removed because a BARCODE may have changed.
 */
export function reconcileHamperSnapshot(
  previousProducts: readonly HamperProduct[],
  nextRows: readonly SeasonalProductRow[],
  options: { forceReprocess?: boolean } = {},
): HamperSnapshotDiffResult {
  const previousGroups = groupByGoldcode(previousProducts);
  const nextGroups = groupByGoldcode(nextRows);
  const nextProductByRowId = new Map<string, HamperProduct>();
  const changes: HamperSnapshotDiffChange[] = [];
  const summary: HamperSnapshotDiffSummary = {
    totalRows: nextRows.length,
    unchangedRows: 0,
    updatedRows: 0,
    priceChangedRows: 0,
    stockChangedRows: 0,
    productInfoChangedRows: 0,
    identityChangedRows: 0,
    sourceMetadataChangedRows: 0,
    processorRebuildRows: 0,
    orderOnlyRows: 0,
    addedRows: 0,
    removedRows: 0,
    unknownPreviousRows: 0,
    unknownCurrentRows: 0,
    processedRows: 0,
  };

  const addUnknownPrevious = (row: HamperProduct) => {
    summary.unknownPreviousRows += 1;
    changes.push({
      kind: 'unknown',
      side: 'previous',
      rowId: row.catalogRowId ?? 'legacy:' + row.goldcode + ':' + row.barcode,
      goldcode: row.goldcode,
      barcode: row.barcode,
      reason: row.catalogIdentityAmbiguous ? 'ambiguous-row-identity' : 'barcode-changed-or-row-multiplicity-changed',
    });
  };

  const addUnknownCurrent = (row: SeasonalProductRow) => {
    summary.unknownCurrentRows += 1;
    summary.processedRows += 1;
    nextProductByRowId.set(row.rowId, toHamperProduct(row));
    changes.push({
      kind: 'unknown',
      side: 'current',
      rowId: row.rowId,
      goldcode: row.goldcode,
      barcode: row.barcode,
      reason: row.identityAmbiguous ? 'ambiguous-row-identity' : 'barcode-changed-or-row-multiplicity-changed',
    });
  };

  const addNew = (row: SeasonalProductRow) => {
    summary.addedRows += 1;
    summary.processedRows += 1;
    nextProductByRowId.set(row.rowId, toHamperProduct(row));
    changes.push({ kind: 'added', rowId: row.rowId, goldcode: row.goldcode, barcode: row.barcode });
  };

  const addRemoved = (row: HamperProduct) => {
    summary.removedRows += 1;
    changes.push({
      kind: 'removed',
      rowId: row.catalogRowId ?? 'legacy:' + row.goldcode + ':' + row.barcode,
      goldcode: row.goldcode,
      barcode: row.barcode,
    });
  };

  const addMatched = (previous: HamperProduct, next: SeasonalProductRow) => {
    const fields = options.forceReprocess ? ['processor' as const] : changedFields(previous, next);
    const exactFingerprint = Boolean(previous.sourceFingerprint) && previous.sourceFingerprint === next.fingerprint;
    if (exactFingerprint && !options.forceReprocess) {
      summary.unchangedRows += 1;
      nextProductByRowId.set(next.rowId, previous);
      changes.push({ kind: 'unchanged', rowId: next.rowId, goldcode: next.goldcode, barcode: next.barcode });
      return;
    }

    const businessFields = fields.filter((field) => field !== 'row-order');
    if (businessFields.length === 0) {
      summary.unchangedRows += 1;
      summary.orderOnlyRows += 1;
      nextProductByRowId.set(next.rowId, {
        ...previous,
        catalogRowId: next.rowId,
        catalogIdentityMode: next.identityMode,
        catalogIdentityAmbiguous: next.identityAmbiguous,
        sourceRowNumber: next.sourceRowNumber,
        stockRaw: next.stockRaw,
        sourceRegularPriceRaw: String(next.sourceColumns[5] ?? ''),
        sourceFingerprint: next.fingerprint,
        sourceColumnsFingerprint: JSON.stringify(next.sourceColumns),
        sourceMetadataFingerprint: JSON.stringify([next.sourceColumns[6], next.sourceColumns[7], next.sourceColumns[9]]),
      });
      changes.push({
        kind: 'unchanged',
        rowId: next.rowId,
        goldcode: next.goldcode,
        barcode: next.barcode,
        fields: ['row-order'],
      });
      return;
    }

    summary.updatedRows += 1;
    if (fields.includes('price')) summary.priceChangedRows += 1;
    if (fields.includes('stock')) summary.stockChangedRows += 1;
    if (fields.includes('product-info') || fields.includes('source-metadata')) summary.productInfoChangedRows += 1;
    if (fields.includes('identity')) summary.identityChangedRows += 1;
    if (fields.includes('source-metadata')) summary.sourceMetadataChangedRows += 1;
    if (fields.includes('processor')) summary.processorRebuildRows += 1;
    summary.processedRows += 1;
    nextProductByRowId.set(next.rowId, toHamperProduct(next));
    changes.push({
      kind: 'updated',
      rowId: next.rowId,
      goldcode: next.goldcode,
      barcode: next.barcode,
      fields,
    });
  };

  const goldcodes = new Set([...previousGroups.keys(), ...nextGroups.keys()]);
  for (const goldcode of goldcodes) {
    const previousGroup = previousGroups.get(goldcode) ?? [];
    const nextGroup = nextGroups.get(goldcode) ?? [];

    if (previousGroup.length === 0) {
      for (const row of nextGroup) {
        if (row.identityAmbiguous) addUnknownCurrent(row);
        else addNew(row);
      }
      continue;
    }

    if (nextGroup.length === 0) {
      previousGroup.forEach(addRemoved);
      continue;
    }

    if (previousGroup.length === 1 && nextGroup.length === 1 &&
        previousGroup[0].catalogIdentityAmbiguous !== true && nextGroup[0].identityAmbiguous !== true) {
      addMatched(previousGroup[0], nextGroup[0]);
      continue;
    }

    const previousByBarcode = new Map<string, HamperProduct>();
    const nextByBarcode = new Map<string, SeasonalProductRow>();
    for (const row of previousGroup) {
      if (isSafeUniqueBarcode(row, previousGroup)) previousByBarcode.set(row.barcode, row);
    }
    for (const row of nextGroup) {
      if (isSafeUniqueBarcode(row, nextGroup)) nextByBarcode.set(row.barcode, row);
    }

    const matchedPrevious = new Set<HamperProduct>();
    const matchedNext = new Set<SeasonalProductRow>();
    for (const [barcode, previous] of previousByBarcode) {
      const next = nextByBarcode.get(barcode);
      if (!next) continue;
      matchedPrevious.add(previous);
      matchedNext.add(next);
      addMatched(previous, next);
    }

    for (const row of previousGroup) {
      if (!matchedPrevious.has(row)) addUnknownPrevious(row);
    }
    for (const row of nextGroup) {
      if (!matchedNext.has(row)) addUnknownCurrent(row);
    }
  }

  const products = nextRows.map((row) => {
    const product = nextProductByRowId.get(row.rowId);
    if (!product) throw new Error('Snapshot Diff không tạo được projection cho rowId: ' + row.rowId);
    return product;
  });

  return { products, summary, changes };
}
