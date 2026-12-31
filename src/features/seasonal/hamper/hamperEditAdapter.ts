import type { HamperCommittedContext } from './hamperCommitGateway';
import type { DisplayContextWorkingState, DisplayContextWorkingSnapshot } from './contextWorkingModel';
import type { DisplayWorkingLine } from './displayHamperData';
import type { DisplayPrice } from './displayPriceParser';

const PRICE_PRESENTATIONS = new Set<DisplayPrice['presentation']>([
  'single', 'discount', 'special', 'unresolved',
]);

function toWorkingLine(line: HamperCommittedContext['giftSets'][number]['lines'][number]): DisplayWorkingLine {
  const presentation = PRICE_PRESENTATIONS.has(line.pricePresentation as DisplayPrice['presentation'])
    ? line.pricePresentation as DisplayPrice['presentation']
    : 'unresolved';
  return {
    rowId: line.catalogRowId,
    committedLineId: line.id,
    name: line.productName,
    goldcode: line.goldcode,
    barcode: line.barcode,
    quantity: line.quantityPerHamper,
    appliedUnitPrice: line.appliedUnitPrice,
    regularUnitPrice: line.regularUnitPrice,
    discountPercentage: line.discountPercentage,
    rawDisplayPrice: line.rawDisplayPrice,
    promotionNote: line.promotionNote,
    pricePresentation: presentation,
    sourceFingerprint: line.sourceFingerprint,
    stockAtSelection: null,
    sourceMissing: false,
    sourceChanged: false,
  };
}

export function snapshotCommittedContext(
  committed: HamperCommittedContext,
): DisplayContextWorkingSnapshot {
  return {
    requestedHamperQuantity: committed.requestedHamperQuantity,
    budgetPerHamper: committed.budgetPerHamper,
    giftSets: [...committed.giftSets]
      .sort((left, right) => left.sortOrder - right.sortOrder)
      .map((giftSet) => ({
        id: giftSet.id,
        name: giftSet.name,
        physicalQuantity: giftSet.physicalQuantity,
        budgetOverridePerHamper: giftSet.budgetOverridePerHamper,
        lines: giftSet.lines.map(toWorkingLine),
      })),
  };
}

export function toDisplayContextEditState(
  committed: HamperCommittedContext,
): DisplayContextWorkingState {
  const base = snapshotCommittedContext(committed);
  return {
    id: committed.id,
    requestedHamperQuantity: base.requestedHamperQuantity,
    budgetPerHamper: base.budgetPerHamper,
    activeGiftSetId: base.giftSets[0]?.id ?? null,
    giftSets: base.giftSets.map((giftSet) => ({
      ...giftSet,
      lines: giftSet.lines.map((line) => ({ ...line })),
    })),
    edit: {
      contextId: committed.id,
      baseRevision: committed.revision,
      base,
    },
  };
}
