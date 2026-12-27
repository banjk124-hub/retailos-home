import type { DisplayProduct, DisplayWorkingLine } from './displayHamperData';

export function reconcileWorkingLine(line: DisplayWorkingLine, latest?: DisplayProduct): DisplayWorkingLine {
  // Older IndexedDB sessions may still carry collectionState. It is no longer
  // a business fact and must not survive reconciliation or drive stock Review.
  const { collectionState: _legacyCollectionState, ...currentLine } = line;
  if (!latest) {
    return line.sourceMissing && !('collectionState' in line)
      ? line
      : { ...currentLine, sourceMissing: true };
  }
  const priceProjectionChanged = latest.displayPrice.effectiveUnitPrice !== line.appliedUnitPrice
    || latest.displayPrice.regularUnitPrice !== (line.regularUnitPrice ?? null)
    || latest.displayPrice.discountPercentage !== (line.discountPercentage ?? null)
    || latest.displayPrice.raw !== line.rawDisplayPrice
    || latest.displayPrice.promotionNote !== (line.promotionNote ?? null)
    || latest.displayPrice.presentation !== (line.pricePresentation ?? 'single');
  const identityChanged = latest.name !== line.name || latest.goldcode !== line.goldcode || latest.barcode !== line.barcode;
  const sourceChanged = Boolean(line.sourceChanged)
    || latest.sourceFingerprint !== line.sourceFingerprint
    || priceProjectionChanged
    || identityChanged;
  if (latest.sourceFingerprint === line.sourceFingerprint
    && line.sourceMissing === latest.identityAmbiguous
    && !priceProjectionChanged && !identityChanged && !line.sourceChanged
    && !('collectionState' in line)) return line;
  return {
    ...currentLine,
    name: latest.name,
    goldcode: latest.goldcode,
    barcode: latest.barcode,
    appliedUnitPrice: latest.displayPrice.effectiveUnitPrice,
    regularUnitPrice: latest.displayPrice.regularUnitPrice,
    discountPercentage: latest.displayPrice.discountPercentage,
    rawDisplayPrice: latest.displayPrice.raw,
    promotionNote: latest.displayPrice.promotionNote,
    pricePresentation: latest.displayPrice.presentation,
    sourceFingerprint: latest.sourceFingerprint,
    sourceMissing: latest.identityAmbiguous,
    // Preserve selection-time drift after refreshing the current source facts.
    sourceChanged,
  };
}

export function calculateDisplayComposition(lines: readonly DisplayWorkingLine[]): {
  itemCount: number;
  total: number | null;
  unresolvedCount: number;
} {
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const unresolvedCount = lines.filter((line) => line.appliedUnitPrice === null || line.sourceMissing).length;
  const totalKnown = unresolvedCount === 0;
  const total = lines.length > 0 && totalKnown
    ? lines.reduce((sum, line) => sum + (line.appliedUnitPrice ?? 0) * line.quantity, 0)
    : null;
  return { itemCount, total, unresolvedCount };
}
