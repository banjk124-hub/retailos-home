import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const source = fs.readFileSync('src/features/seasonal/hamper/contextWorkingModel.ts', 'utf8');
const javascript = ts.transpile(source, { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 })
  .replace("import type { DisplayWorkingLine } from './displayHamperData';", '')
  .replace("import type { CompositionLine } from './compositionModel';", '')
  .replace("import { buildHamperWorkingContextReview } from './contextReviewModel';", 'const buildHamperWorkingContextReview = (draft) => draft;');
const model = await import('data:text/javascript;base64,' + Buffer.from(javascript).toString('base64'));

const line = (rowId, quantity = 2) => ({
  rowId, name: rowId, goldcode: '0001', barcode: '8931', quantity,
  appliedUnitPrice: 10000, rawDisplayPrice: '10000', sourceFingerprint: 'fp-' + rowId,
  stockAtSelection: 5, sourceMissing: false,
});
let context = model.createDisplayContextWorkingState('context-1', 'set-1');
assert.equal(context.activeGiftSetId, 'set-1');
assert.equal(context.giftSets.length, 1);

const added = model.addDisplayGiftSet(context, {
  id: 'set-2', name: 'Hamper 2', physicalQuantity: 3, budgetOverridePerHamper: 25000, lines: [],
});
assert.equal(added.ok, true);
context = added.context;
assert.equal(context.activeGiftSetId, 'set-2');
assert.equal(context.giftSets.length, 2);

context = model.addDisplayLineToGiftSet(context, 'set-1', line('product-a')).context;
context = model.addDisplayLineToGiftSet(context, 'set-2', line('product-b', 4)).context;
assert.deepEqual(context.giftSets.map((set) => set.lines.map((entry) => entry.rowId)), [['product-a'], ['product-b']]);

const updated = model.updateDisplayGiftSetLine(context, 'set-1', 'product-a', (entry) => ({ ...entry, quantity: 5 }));
assert.equal(updated.context.giftSets[0].lines[0].quantity, 5);
assert.equal(updated.context.giftSets[1].lines[0].quantity, 4, 'editing one Gift Set must not mutate its sibling');

const quantityUpdated = model.updateDisplayGiftSet(context, 'set-2', { physicalQuantity: 7 });
assert.equal(quantityUpdated.context.giftSets[1].physicalQuantity, 7);
assert.equal(quantityUpdated.context.giftSets[0].physicalQuantity, 1);

assert.equal(model.addDisplayGiftSet(context, {
  id: 'set-1', name: 'Duplicate', physicalQuantity: 1, budgetOverridePerHamper: null, lines: [],
}).reason, 'GIFT_SET_ID_DUPLICATE');
assert.equal(model.addDisplayGiftSet(context, {
  id: 'set-3', name: 'Invalid quantity', physicalQuantity: 0, budgetOverridePerHamper: null, lines: [],
}).reason, 'GIFT_SET_QUANTITY_INVALID');
assert.equal(model.addDisplayLineToGiftSet(context, 'set-1', line('product-a')).reason, 'LINE_DUPLICATE');
assert.equal(model.removeDisplayGiftSet(context, 'set-1').ok, true);
assert.equal(model.removeDisplayGiftSet(model.createDisplayContextWorkingState('one', 'only'), 'only').reason, 'GIFT_SET_LAST_REMAINS');

const selected = model.selectDisplayGiftSet(context, 'set-1');
assert.equal(selected.context.activeGiftSetId, 'set-1');
const normalized = model.createDisplayContextFromLines('legacy-context', 'legacy-gift-set', [line('legacy-product')]);
assert.equal(normalized.id, 'legacy-context');
assert.equal(normalized.activeGiftSetId, 'legacy-gift-set');
assert.deepEqual(model.flattenDisplayContextLines(normalized).map((entry) => entry.rowId), ['legacy-product']);

const replaced = model.replaceDisplayGiftSetLines(normalized, 'legacy-gift-set', [line('replacement')]);
assert.equal(replaced.ok, true);
assert.deepEqual(replaced.context.giftSets[0].lines.map((entry) => entry.rowId), ['replacement']);
assert.equal(model.replaceDisplayGiftSetLines(normalized, 'missing', []).reason, 'GIFT_SET_NOT_FOUND');
assert.equal(model.replaceDisplayGiftSetLines(normalized, 'legacy-gift-set', [line('same'), line('same')]).reason, 'LINE_DUPLICATE');

const reviewDraft = model.toHamperWorkingContextDraft(context);
assert.equal(reviewDraft.giftSets.length, 2);
assert.equal(reviewDraft.giftSets[0].lines[0].quantity, 2);
assert.equal(reviewDraft.giftSets[1].physicalQuantity, 3);

console.log('HMP-R2A Context/Gift Set ownership and mutation isolation tests passed.');
