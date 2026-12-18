import type { DisplayProduct, DisplayWorkingLine } from './displayHamperData';

export function reconcileWorkingLine(line: DisplayWorkingLine, latest?: DisplayProduct): DisplayWorkingLine {
  if (!latest) return line.sourceMissing ? line : { ...line, sourceMissing: true };
  if (latest.sourceFingerprint === line.sourceFingerprint && line.sourceMissing === latest.identityAmbiguous) return line;
  const collectionState = latest.stock === 0 && line.stockAtSelection !== 0 && line.collectionState !== 'collected'
    ? 'needs-resolution'
    : line.collectionState === 'needs-resolution' && latest.stock !== 0 && latest.stock !== null
      ? 'not-collected'
      : line.collectionState;
  return {
    ...line,
    name: latest.name,
    goldcode: latest.goldcode,
    barcode: latest.barcode,
    appliedUnitPrice: latest.displayPrice.effectiveUnitPrice,
    regularUnitPrice: latest.displayPrice.regularUnitPrice,
    discountPercentage: latest.displayPrice.discountPercentage,
    rawDisplayPrice: latest.displayPrice.raw,
    sourceFingerprint: latest.sourceFingerprint,
    collectionState,
    sourceMissing: latest.identityAmbiguous,
  };
}
