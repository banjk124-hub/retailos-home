import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const compositionSource = fs.readFileSync('src/features/seasonal/hamper/compositionModel.ts', 'utf8');
const reviewSource = fs.readFileSync('src/features/seasonal/hamper/reviewModel.ts', 'utf8');
const compositionJavascript = ts.transpile(compositionSource, { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 });
const reviewJavascript = ts.transpile(reviewSource, { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 })
  .replace("import { summarizeComposition } from './compositionModel';", '');
const javascript = compositionJavascript + '\n' + reviewJavascript;
const model = await import('data:text/javascript;base64,' + Buffer.from(javascript).toString('base64'));

function line(overrides = {}) {
  return {
    rowId: 'row-1', name: 'Sản phẩm A', goldcode: '000123', barcode: '893000000001',
    quantity: 2, unitPrice: 10000, sourceFingerprint: 'fp-1',
    sourceStatus: 'available', collectionState: 'not-collected', ...overrides,
  };
}

const clean = model.buildReview([line()]);
assert.equal(clean.summary.total, 20000);
assert.equal(clean.blockingCount, 0);
assert.equal(clean.warningCount, 0);
assert.equal(clean.isLocallyReviewable, true);
assert.equal(clean.lines[0].lineTotal, 20000);
assert.deepEqual(clean.issues, []);

const cases = [
  ['missing', 'SOURCE_MISSING'],
  ['ambiguous', 'IDENTITY_AMBIGUOUS'],
  ['changed', 'SOURCE_CHANGED'],
  ['unverified', 'SOURCE_UNVERIFIED'],
];
for (const [sourceStatus, code] of cases) {
  const result = model.buildReview([line({ sourceStatus })]);
  assert.ok(result.issues.some((entry) => entry.code === code && entry.severity === 'blocking'));
  assert.equal(result.summary.total, null);
  assert.equal(result.isLocallyReviewable, false);
  assert.equal(result.lines[0].lineTotal, null);
}
for (const unitPrice of [null, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
  const result = model.buildReview([line({ unitPrice })]);
  assert.ok(result.issues.some((entry) => entry.code === 'PRICE_UNRESOLVED'));
  assert.equal(result.summary.total, null);
}
for (const quantity of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
  const result = model.buildReview([line({ quantity })]);
  assert.ok(result.issues.some((entry) => entry.code === 'QUANTITY_INVALID'));
  assert.equal(result.summary.total, null);
}

// Collection resolution remains a warning, not an invented blocker.
const collection = model.buildReview([line({ collectionState: 'needs-resolution' })]);
assert.equal(collection.blockingCount, 0);
assert.equal(collection.warningCount, 1);
assert.equal(collection.isLocallyReviewable, true);
assert.equal(collection.summary.total, 20000);

// Mixed issues are independently reported and retain stable product identity.
const mixed = model.buildReview([
  line({ rowId: 'a', sourceStatus: 'ambiguous', unitPrice: null }),
  line({ rowId: 'b', collectionState: 'needs-resolution' }),
]);
assert.equal(mixed.blockingCount, 2);
assert.equal(mixed.warningCount, 1);
assert.ok(mixed.issues.some((entry) => entry.rowId === 'a' && entry.code === 'IDENTITY_AMBIGUOUS'));
assert.ok(mixed.issues.some((entry) => entry.rowId === 'a' && entry.code === 'PRICE_UNRESOLVED'));
assert.ok(mixed.issues.some((entry) => entry.rowId === 'b' && entry.code === 'COLLECTION_NEEDS_RESOLUTION'));

const empty = model.buildReview([]);
assert.equal(empty.summary.total, null);
assert.equal(empty.issues[0].code, 'COMPOSITION_EMPTY');
assert.equal(empty.isLocallyReviewable, false);

console.log('HMP-NEXT-02 Review projection and validation matrix passed.');

const presentation = fs.readFileSync('src/features/seasonal/hamper/DisplayHamperPresentation.tsx', 'utf8');
const workspace = fs.readFileSync('src/features/seasonal/hamper/DisplayHamperWorkspace.tsx', 'utf8');
assert.match(presentation, /DisplayHamperDecisionPresentation platform=\{platform\} kind="review"/);
assert.match(presentation, /reviewProjection\.summary/);
assert.match(presentation, /reviewProjection\.issues\.map/);
assert.match(presentation, /onBackdropDismiss=\{\(\) => void closeReview\(\)\}/);
assert.match(workspace, /buildReview\(adaptDisplayWorkingLines\(lines, productById\)\)/);
assert.match(workspace, /reviewProjection=\{reviewProjection\}/);
assert.doesNotMatch(presentation.slice(presentation.indexOf('{reviewOpen &&'), presentation.indexOf('{exitPrompt &&')), /fetch\(|supabase|GenUI\./i);
assert.match(presentation, /disabled>Commit chưa khả dụng/);
console.log('HMP-NEXT-02 existing modal choreography boundary and projection-only rendering contract passed.');

const overflowReview = model.buildReview([line({ unitPrice: Number.MAX_VALUE, quantity: 2 })]);
assert.ok(overflowReview.issues.some((entry) => entry.code === 'TOTAL_OVERFLOW' && entry.severity === 'blocking'));
assert.equal(overflowReview.lines[0].lineTotal, null);
assert.equal(overflowReview.isLocallyReviewable, false);
