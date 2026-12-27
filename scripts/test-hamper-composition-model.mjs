import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const source = fs.readFileSync('src/features/seasonal/hamper/compositionModel.ts', 'utf8');
const reconciliationSource = fs.readFileSync('src/features/seasonal/hamper/displayWorkingState.ts', 'utf8');
const compilerOptions = { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 };
const javascript = ts.transpile(source, compilerOptions)
  + '\n' + ts.transpile(reconciliationSource, compilerOptions);
const model = await import('data:text/javascript;base64,' + Buffer.from(javascript).toString('base64'));

function legacy(overrides = {}) {
  return {
    rowId: 'row-1',
    name: 'Sản phẩm A',
    goldcode: '000123',
    barcode: '893000000001',
    quantity: 2,
    appliedUnitPrice: 10000,
    regularUnitPrice: 12000,
    discountPercentage: null,
    rawDisplayPrice: '10000',
    promotionNote: null,
    pricePresentation: 'single',
    sourceFingerprint: 'fp-1',
    stockAtSelection: 10,
    collectionState: 'not-collected',
    sourceMissing: false,
    ...overrides,
  };
}

function latest(overrides = {}) {
  return {
    name: 'Sản phẩm A',
    goldcode: '000123',
    barcode: '893000000001',
    sourceFingerprint: 'fp-1',
    identityAmbiguous: false,
    displayPrice: { effectiveUnitPrice: 10000 },
    ...overrides,
  };
}

const unchanged = model.adaptDisplayWorkingLine(legacy(), latest());
assert.equal(unchanged.sourceStatus, 'available');
assert.equal(unchanged.unitPrice, 10000);
assert.equal(unchanged.quantity, 2);

// Legacy sourceMissing=true has no reliable cause; preserve uncertainty.
const legacyUnknown = model.adaptDisplayWorkingLine(legacy({ sourceMissing: true }), undefined);
assert.equal(legacyUnknown.sourceStatus, 'unverified');

// Current source proves ambiguity or absence independently.
assert.equal(model.adaptDisplayWorkingLine(legacy(), latest({ identityAmbiguous: true })).sourceStatus, 'ambiguous');
assert.equal(model.adaptDisplayWorkingLine(legacy(), undefined).sourceStatus, 'missing');

// Fingerprint drift is visible as changed, even when identity remains resolvable.
const changed = model.adaptDisplayWorkingLine(legacy(), latest({
  sourceFingerprint: 'fp-2',
  displayPrice: { effectiveUnitPrice: 9000 },
}));
assert.equal(changed.sourceStatus, 'changed');
assert.equal(changed.unitPrice, 9000);

// Integration regression: a catalog refresh reconciles the Working State first.
// The updated price/fingerprint must not erase the fact that it changed after selection.
const reconciled = model.reconcileWorkingLine(legacy(), latest({
  sourceFingerprint: 'fp-2',
  displayPrice: { effectiveUnitPrice: 9000 },
}));
assert.equal(reconciled.appliedUnitPrice, 9000);
assert.equal(reconciled.sourceFingerprint, 'fp-2');
assert.equal(reconciled.sourceChanged, true);
assert.equal(model.adaptDisplayWorkingLine(reconciled, latest({
  sourceFingerprint: 'fp-2',
  displayPrice: { effectiveUnitPrice: 9000 },
})).sourceStatus, 'changed');

// The marker remains sticky across subsequent refreshes and JSON persistence.
const restored = JSON.parse(JSON.stringify(reconciled));
const reconciledAgain = model.reconcileWorkingLine(restored, latest({
  sourceFingerprint: 'fp-2',
  displayPrice: { effectiveUnitPrice: 9000 },
}));
assert.equal(reconciledAgain.sourceChanged, true);
assert.equal(model.adaptDisplayWorkingLine(reconciledAgain, latest({
  sourceFingerprint: 'fp-2',
  displayPrice: { effectiveUnitPrice: 9000 },
})).sourceStatus, 'changed');

// Quantity and price invariants prevent a misleading total.
const valid = model.adaptDisplayWorkingLine(legacy(), latest());
assert.deepEqual(model.summarizeComposition([valid]), {
  lineCount: 1, itemCount: 2, total: 20000, unresolvedCount: 0, invalidQuantityCount: 0,
});
for (const quantity of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
  const summary = model.summarizeComposition([{ ...valid, quantity }]);
  assert.equal(summary.total, null);
  assert.equal(summary.invalidQuantityCount, 1);
}
for (const unitPrice of [null, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
  const summary = model.summarizeComposition([{ ...valid, unitPrice }]);
  assert.equal(summary.total, null);
  assert.equal(summary.unresolvedCount, 1);
}
for (const sourceStatus of ['missing', 'ambiguous', 'changed', 'unverified']) {
  const summary = model.summarizeComposition([{ ...valid, sourceStatus }]);
  assert.equal(summary.total, null);
  assert.equal(summary.unresolvedCount, 1);
}

// Legacy collection status is accepted in persisted input but excluded from Composition.
for (const collectionState of ['collected', 'needs-resolution']) {
  const projected = model.adaptDisplayWorkingLine(legacy({ collectionState }), latest());
  assert.equal(projected.sourceStatus, 'available');
  assert.equal(Object.hasOwn(projected, 'collectionState'), false);
}

console.log('HMP-NEXT-01 local Composition adapter, legacy ambiguity preservation, source status, quantity and total invariants passed.');

const overflow = model.summarizeComposition([{ ...valid, unitPrice: Number.MAX_VALUE, quantity: 2 }]);
assert.equal(overflow.total, null);
