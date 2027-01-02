import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const options = { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 };
const read = (path) => fs.readFileSync(path, 'utf8');
const composition = ts.transpile(read('src/features/seasonal/hamper/compositionModel.ts'), options);
const review = ts.transpile(read('src/features/seasonal/hamper/reviewModel.ts'), options)
  .replace("import { summarizeComposition } from './compositionModel';", '');
const contextReview = ts.transpile(read('src/features/seasonal/hamper/contextReviewModel.ts'), options)
  .replace("import { buildReview } from './reviewModel';", '');
const working = ts.transpile(read('src/features/seasonal/hamper/contextWorkingModel.ts'), options)
  .replace("import { buildHamperWorkingContextReview } from './contextReviewModel';", '');
const javascript = [composition, review, contextReview, working].join('\n');
const model = await import('data:text/javascript;base64,' + Buffer.from(javascript).toString('base64'));

function productLine(overrides = {}) {
  return {
    rowId: 'product-a',
    name: 'Sản phẩm A',
    goldcode: '00012345',
    barcode: '8931234567890',
    quantity: 2,
    appliedUnitPrice: 10000,
    regularUnitPrice: 12000,
    discountPercentage: null,
    rawDisplayPrice: '10000',
    promotionNote: null,
    pricePresentation: 'single',
    sourceFingerprint: 'source-a',
    sourceMissing: false,
    sourceChanged: false,
    ...overrides,
  };
}

const initial = model.createDisplayContextWorkingState('context-a', 'gift-set-a');
assert.equal(initial.id, 'context-a');
assert.equal(initial.activeGiftSetId, 'gift-set-a');
assert.equal(initial.giftSets.length, 1);
assert.equal(initial.giftSets[0].physicalQuantity, 1);
assert.equal(initial.requestedHamperQuantity, null);
assert.equal(initial.budgetPerHamper, null);

const duplicateId = model.addDisplayGiftSet(initial, {
  id: 'gift-set-a', name: 'Trùng', physicalQuantity: 1, budgetOverridePerHamper: null, lines: [],
});
assert.deepEqual(duplicateId, { ok: false, reason: 'GIFT_SET_ID_DUPLICATE' });

const invalidQuantity = model.addDisplayGiftSet(initial, {
  id: 'gift-set-b', name: 'Set B', physicalQuantity: 0, budgetOverridePerHamper: null, lines: [],
});
assert.deepEqual(invalidQuantity, { ok: false, reason: 'GIFT_SET_QUANTITY_INVALID' });

const lineA = productLine();
const addedLine = model.addDisplayLineToGiftSet(initial, 'gift-set-a', lineA);
assert.equal(addedLine.ok, true);
if (!addedLine.ok) throw new Error('Valid Product Line was rejected.');
assert.equal(addedLine.context.giftSets[0].lines.length, 1);
assert.equal(model.addDisplayLineToGiftSet(addedLine.context, 'gift-set-a', lineA).reason, 'LINE_DUPLICATE');

const updatedLine = model.updateDisplayGiftSetLine(addedLine.context, 'gift-set-a', 'product-a',
  (current) => ({ ...current, quantity: 3 }));
assert.equal(updatedLine.ok, true);
if (!updatedLine.ok) throw new Error('Existing Product Line could not be updated.');
assert.equal(updatedLine.context.giftSets[0].lines[0].quantity, 3);

const newSet = {
  id: 'gift-set-b',
  name: 'Set B',
  physicalQuantity: 2,
  budgetOverridePerHamper: 25000,
  lines: [productLine({ rowId: 'product-b', name: 'Sản phẩm B', quantity: 1 })],
};
const supplemented = model.addDisplayGiftSet(updatedLine.context, newSet);
assert.equal(supplemented.ok, true);
if (!supplemented.ok) throw new Error('Distinct Gift Set could not be appended.');
assert.equal(supplemented.context.giftSets.length, 2);
assert.equal(supplemented.context.activeGiftSetId, 'gift-set-b');
assert.equal(supplemented.context.giftSets[0].lines[0].quantity, 3,
  'Appending a new Gift Set must not mutate an existing Gift Set or its Product Lines.');
assert.equal(supplemented.context.giftSets[1].lines[0].rowId, 'product-b');

const reviewProjection = model.reviewDisplayContextWorkingState(supplemented.context);
assert.equal(reviewProjection.summary.giftSetCount, 2);
assert.equal(reviewProjection.summary.physicalHamperCount, 3);
assert.equal(reviewProjection.summary.itemCount, 5);
assert.equal(reviewProjection.giftSets.length, 2);
assert.equal(reviewProjection.productDemand.find((entry) => entry.rowId === 'product-a')?.requiredQuantity, 3);
assert.equal(reviewProjection.productDemand.find((entry) => entry.rowId === 'product-b')?.requiredQuantity, 2);

const withEmptyGiftSet = {
  ...supplemented.context,
  giftSets: [...supplemented.context.giftSets, {
    id: 'gift-set-empty', name: 'Hamper rỗng', physicalQuantity: 1,
    budgetOverridePerHamper: null, lines: [],
  }],
};
const emptyGiftSetReview = model.reviewDisplayContextWorkingState(withEmptyGiftSet);
assert.ok(emptyGiftSetReview.issues.some((entry) => entry.code === 'GIFT_SET_EMPTY'),
  'A Gift Set with no products must be a blocking Review issue');
assert.equal(emptyGiftSetReview.isLocallyReviewable, false,
  'Review must not allow Save while any Gift Set is empty');

const selected = model.selectDisplayGiftSet(supplemented.context, 'gift-set-a');
assert.equal(selected.ok, true);
if (!selected.ok) throw new Error('Existing Gift Set could not be selected.');
assert.equal(selected.context.giftSets.length, 2);
assert.equal(selected.context.activeGiftSetId, 'gift-set-a');

const replaced = model.replaceDisplayGiftSetLines(selected.context, 'gift-set-a', [
  productLine({ rowId: 'replacement-a' }),
]);
assert.equal(replaced.ok, true);
if (!replaced.ok) throw new Error('Valid line replacement was rejected.');
assert.deepEqual(replaced.context.giftSets[0].lines.map((entry) => entry.rowId), ['replacement-a']);
assert.deepEqual(model.replaceDisplayGiftSetLines(selected.context, 'gift-set-a', [
  productLine({ rowId: 'duplicate' }), productLine({ rowId: 'duplicate' }),
]), { ok: false, reason: 'LINE_DUPLICATE' });

const removedLine = model.removeDisplayGiftSetLine(replaced.context, 'gift-set-a', 'replacement-a');
assert.equal(removedLine.ok, true);
if (!removedLine.ok) throw new Error('Product Line removal failed.');
assert.equal(removedLine.context.giftSets[0].lines.length, 0);

const removedSet = model.removeDisplayGiftSet(removedLine.context, 'gift-set-a');
assert.equal(removedSet.ok, true);
if (!removedSet.ok) throw new Error('Gift Set removal failed.');
assert.equal(removedSet.context.giftSets.length, 1);
assert.equal(removedSet.context.activeGiftSetId, 'gift-set-b');
assert.equal(model.removeDisplayGiftSet(removedSet.context, 'gift-set-b').reason, 'GIFT_SET_LAST_REMAINS');

const legacy = model.createDisplayContextFromLines('legacy-context', 'legacy-gift-set', [productLine({ rowId: 'legacy-product' })]);
assert.deepEqual(model.flattenDisplayContextLines(legacy).map((entry) => entry.rowId), ['legacy-product']);

const draft = model.toHamperWorkingContextDraft(supplemented.context);
assert.equal(draft.id, 'context-a');
assert.equal(draft.giftSets.length, 2);
assert.equal(draft.giftSets[0].lines[0].sourceStatus, 'available');
assert.equal(Object.hasOwn(draft, 'customerId'), false,
  'Customer/PII routing is not part of the local composition aggregate.');
assert.equal(Object.hasOwn(draft, 'customerPhone'), false,
  'Customer/PII routing is not part of the local composition aggregate.');

console.log('HMP Context Working Model: identity, command guards, per-Gift-Set composition, supplement-as-new-configuration and Review projection passed.');
