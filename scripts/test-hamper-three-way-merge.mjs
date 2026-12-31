import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const source = fs.readFileSync('src/features/seasonal/hamper/contextThreeWayMerge.ts', 'utf8');
const javascript = ts.transpile(source, {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ES2022,
});
const model = await import('data:text/javascript;base64,' + Buffer.from(javascript).toString('base64'));

function line(overrides = {}) {
  return {
    rowId: 'row-1',
    committedLineId: '50000000-0000-4000-8000-000000000001',
    name: 'Trà xanh',
    goldcode: '00012345',
    barcode: '8930000000000',
    quantity: 1,
    appliedUnitPrice: 100,
    regularUnitPrice: 120,
    discountPercentage: 16.67,
    rawDisplayPrice: '100',
    promotionNote: null,
    pricePresentation: 'discount',
    sourceFingerprint: 'fingerprint-1',
    stockAtSelection: 20,
    sourceMissing: false,
    sourceChanged: false,
    ...overrides,
  };
}

function giftSet(overrides = {}) {
  return {
    id: '40000000-0000-4000-8000-000000000001',
    name: 'Hamper 1',
    physicalQuantity: 1,
    budgetOverridePerHamper: null,
    lines: [line()],
    ...overrides,
  };
}

function context(overrides = {}) {
  return {
    id: '30000000-0000-4000-8000-000000000001',
    requestedHamperQuantity: 1,
    budgetPerHamper: 500000,
    activeGiftSetId: '40000000-0000-4000-8000-000000000001',
    giftSets: [giftSet()],
    ...overrides,
  };
}

const base = context();
const localNonOverlap = context({
  requestedHamperQuantity: 2,
  giftSets: [giftSet({ physicalQuantity: 2 })],
});
const remoteNonOverlap = context({
  budgetPerHamper: 450000,
  giftSets: [giftSet({ lines: [line({ appliedUnitPrice: 90, regularUnitPrice: 120, rawDisplayPrice: '90' })] })],
});
const nonOverlap = model.mergeCommittedContextThreeWay(base, localNonOverlap, remoteNonOverlap, 2);
assert.equal(nonOverlap.conflicts.length, 0, 'disjoint changes merge without employee conflict');
assert.equal(nonOverlap.context.requestedHamperQuantity, 2);
assert.equal(nonOverlap.context.budgetPerHamper, 450000);
assert.equal(nonOverlap.context.giftSets[0].physicalQuantity, 2);
assert.equal(nonOverlap.context.giftSets[0].lines[0].appliedUnitPrice, 90);
assert.equal(nonOverlap.context.edit.baseRevision, 2, 'successful merge rebases on the latest revision');

const localOverlap = context({
  giftSets: [giftSet({ lines: [line({ quantity: 2 })] })],
});
const remoteOverlap = context({
  giftSets: [giftSet({ lines: [line({ quantity: 3 })] })],
});
const overlap = model.mergeCommittedContextThreeWay(base, localOverlap, remoteOverlap, 3);
assert.equal(overlap.conflicts.length, 1);
assert.equal(overlap.conflicts[0].scope, 'line');
assert.equal(overlap.conflicts[0].field, 'quantity');
assert.equal(overlap.conflicts[0].baseValue, 1);
assert.equal(overlap.conflicts[0].localValue, 2);
assert.equal(overlap.conflicts[0].remoteValue, 3);

const keepLocal = model.applyContextMergeConflictChoice(overlap.context, overlap.conflicts[0], 'local');
assert.equal(keepLocal.giftSets[0].lines[0].quantity, 2);
const keepRemote = model.applyContextMergeConflictChoice(overlap.context, overlap.conflicts[0], 'remote');
assert.equal(keepRemote.giftSets[0].lines[0].quantity, 3);

const localDelete = context({ giftSets: [giftSet({ lines: [] })] });
const remoteEdit = context({ giftSets: [giftSet({ lines: [line({ appliedUnitPrice: 80 })] })] });
const deleteVsEdit = model.mergeCommittedContextThreeWay(base, localDelete, remoteEdit, 4);
assert.equal(deleteVsEdit.conflicts.length, 1, 'delete versus remote edit requires an explicit decision');
assert.equal(deleteVsEdit.conflicts[0].field, '$exists');
assert.equal(deleteVsEdit.conflicts[0].localValue, null);
const acceptRemoteLine = model.applyContextMergeConflictChoice(deleteVsEdit.context, deleteVsEdit.conflicts[0], 'remote');
assert.equal(acceptRemoteLine.giftSets[0].lines.length, 1);
const keepLocalDelete = model.applyContextMergeConflictChoice(deleteVsEdit.context, deleteVsEdit.conflicts[0], 'local');
assert.equal(keepLocalDelete.giftSets[0].lines.length, 0);

const localGiftSetAddition = context({
  giftSets: [giftSet(), giftSet({
    id: '40000000-0000-4000-8000-000000000002',
    name: 'Hamper thêm trên thiết bị',
    lines: [line({ rowId: 'row-2', committedLineId: undefined })],
  })],
});
const remoteGiftSetAddition = context({
  giftSets: [giftSet(), giftSet({
    id: '40000000-0000-4000-8000-000000000003',
    name: 'Hamper thêm trên thiết bị khác',
    lines: [line({ rowId: 'row-3', committedLineId: undefined })],
  })],
});
const independentAdds = model.mergeCommittedContextThreeWay(base, localGiftSetAddition, remoteGiftSetAddition, 5);
assert.equal(independentAdds.conflicts.length, 0, 'independent Gift Set additions merge');
assert.equal(independentAdds.context.giftSets.length, 3);

const concurrentSameAddition = context({
  giftSets: [giftSet(), giftSet({
    id: '40000000-0000-4000-8000-000000000004',
    name: 'Gift Set cùng tạo',
    lines: [line({ rowId: 'row-4', committedLineId: undefined })],
  })],
});
const conflictingAdds = model.mergeCommittedContextThreeWay(base, concurrentSameAddition, {
  ...context(),
  giftSets: [giftSet(), giftSet({
    id: '40000000-0000-4000-8000-000000000004',
    name: 'Gift Set cùng tạo khác nội dung',
    lines: [line({ rowId: 'row-5', committedLineId: undefined })],
  })],
}, 6);
assert.equal(conflictingAdds.conflicts.length, 1, 'same identity with different concurrent additions is a conflict');

console.log('HMP-R5/R6 field-aware three-way Context merge tests passed.');
