import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source = fs.readFileSync('src/features/seasonal/hamper/displayWorkingState.ts', 'utf8');
const javascript = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const module = { exports: {} };
vm.runInNewContext(javascript, { module, exports: module.exports });
const { reconcileWorkingLine, calculateDisplayComposition } = module.exports;

const baseLine = {
  rowId: 'row-1', name: 'Sản phẩm cũ', goldcode: '0001', barcode: '8930001',
  quantity: 3, appliedUnitPrice: 10000, regularUnitPrice: 12000, discountPercentage: 17,
  rawDisplayPrice: 'SPOT: 10.000đ', promotionNote: null, pricePresentation: 'discount', sourceFingerprint: 'source-v1',
  stockAtSelection: 5, collectionState: 'not-collected', sourceMissing: false,
};
const product = (overrides = {}) => ({
  rowId: 'row-1', name: 'Sản phẩm mới', goldcode: '0001', barcode: '8930001',
  stockRaw: '4', stock: 4, regularPriceRaw: '12.000', sourceUpdatedAt: '',
  information: '', barcodeImageUrl: null, bannerUrl: null, identityMode: 'barcode',
  identityAmbiguous: false, sourceFingerprint: 'source-v2',
  displayPrice: { raw: 'SPOT: 9.000đ', effectiveUnitPrice: 9000, regularUnitPrice: 12000,
    discountPercentage: 25, promotionNote: null, presentation: 'discount', status: 'resolved', parserVersion: 6 },
  fingerprint: 'projection-v2',
  ...overrides,
});

const missing = reconcileWorkingLine(baseLine);
assert.equal(missing.sourceMissing, true);
assert.equal(missing.quantity, 3);
assert.equal(missing.appliedUnitPrice, 10000);
assert.equal(Object.hasOwn(missing, 'collectionState'), false, 'Legacy collection state is stripped even when the latest source row is unavailable.');

const priceAndStockChanged = reconcileWorkingLine(baseLine, product({ stock: 0, stockRaw: '0' }));
assert.equal(Object.hasOwn(priceAndStockChanged, 'collectionState'), false, 'Zero stock must not create a physical-collection decision.');
assert.equal(priceAndStockChanged.appliedUnitPrice, 9000);
assert.equal(priceAndStockChanged.regularUnitPrice, 12000);
assert.equal(priceAndStockChanged.discountPercentage, 25);
assert.equal(priceAndStockChanged.quantity, 3);

const legacyCollected = reconcileWorkingLine({ ...baseLine, collectionState: 'collected' }, product({ stock: 0, stockRaw: '0' }));
assert.equal(Object.hasOwn(legacyCollected, 'collectionState'), false, 'Legacy collected state is not treated as physical evidence.');

const legacyNeedsResolution = reconcileWorkingLine({ ...baseLine, collectionState: 'needs-resolution' }, product({ stock: 0, stockRaw: '0' }));
assert.equal(Object.hasOwn(legacyNeedsResolution, 'collectionState'), false, 'Legacy needs-resolution state cannot block current stock Review.');

const cleanBaseLine = { ...baseLine };
delete cleanBaseLine.collectionState;

const ambiguous = reconcileWorkingLine(baseLine, product({ identityAmbiguous: true }));
assert.equal(ambiguous.sourceMissing, true);

const parserReprocessed = reconcileWorkingLine(baseLine, product({
  name: baseLine.name,
  sourceFingerprint: 'source-v1',
  displayPrice: { raw: 'SPOT: 9.000đ', effectiveUnitPrice: 9000, regularUnitPrice: 12000,
    discountPercentage: 25, promotionNote: null, presentation: 'discount', status: 'resolved', parserVersion: 6 },
}));
assert.equal(parserReprocessed.appliedUnitPrice, 9000);
assert.equal(parserReprocessed.discountPercentage, 25);
assert.equal(parserReprocessed.quantity, 3);

const unchanged = reconcileWorkingLine(cleanBaseLine, product({
  sourceFingerprint: 'source-v1',
  name: baseLine.name,
  displayPrice: { raw: baseLine.rawDisplayPrice, effectiveUnitPrice: baseLine.appliedUnitPrice,
    regularUnitPrice: baseLine.regularUnitPrice, discountPercentage: baseLine.discountPercentage,
    promotionNote: null, presentation: 'discount', status: 'resolved', parserVersion: 6 },
  identityAmbiguous: false,
}));
assert.equal(unchanged, cleanBaseLine);

const composition = calculateDisplayComposition([
  { ...baseLine, quantity: 2, appliedUnitPrice: 10000, collectionState: 'needs-resolution' },
  { ...baseLine, rowId: 'row-2', quantity: 1, appliedUnitPrice: 15000 },
]);
assert.equal(composition.itemCount, 3);
assert.equal(composition.total, 35000);
assert.equal(composition.unresolvedCount, 0);

const unresolvedComposition = calculateDisplayComposition([
  { ...baseLine, appliedUnitPrice: null },
]);
assert.equal(unresolvedComposition.total, null);
assert.equal(unresolvedComposition.unresolvedCount, 1);

const missingSourceComposition = calculateDisplayComposition([
  { ...baseLine, sourceMissing: true },
]);
assert.equal(missingSourceComposition.total, null);
assert.equal(missingSourceComposition.unresolvedCount, 1);

const emptyComposition = calculateDisplayComposition([]);
assert.equal(emptyComposition.itemCount, 0);
assert.equal(emptyComposition.total, null);
assert.equal(emptyComposition.unresolvedCount, 0);

console.log('Hamper Display Working State reconciliation fixtures passed.');
