import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const options = { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 };
const source = fs.readFileSync('src/features/seasonal/hamper/hamperCommitContract.ts', 'utf8');
const javascript = ts.transpile(source, options);
const model = await import('data:text/javascript;base64,' + Buffer.from(javascript).toString('base64'));

const context = {
  id: 'local-context-session',
  requestedHamperQuantity: 4,
  budgetPerHamper: 250000,
  activeGiftSetId: '40000000-0000-4000-8000-000000000001',
  giftSets: [{
    id: '40000000-0000-4000-8000-000000000001',
    name: 'Hamper 1',
    physicalQuantity: 4,
    budgetOverridePerHamper: null,
    lines: [{
      rowId: 'seasonal-row-1',
      name: 'Trà xanh',
      goldcode: '00012345',
      barcode: '8930000000000',
      quantity: 1,
      appliedUnitPrice: 0,
      regularUnitPrice: null,
      discountPercentage: null,
      rawDisplayPrice: '0',
      promotionNote: null,
      pricePresentation: 'single',
      sourceFingerprint: 'source-fingerprint-1',
      stockAtSelection: 99,
      sourceMissing: false,
    }],
  }],
};
const stockReview = {
  assessments: [{
    rowId: 'seasonal-row-1',
    name: 'Trà xanh',
    requiredQuantity: 4,
    availableStock: 2,
    shortageQuantity: 2,
    state: 'shortage',
    snapshotReleaseId: 'release-2026-12-31',
    snapshotDate: '2026-12-31',
    sourceFingerprint: 'source-fingerprint-1',
    snapshotSourceFingerprint: 'source-fingerprint-1',
    assessmentKey: 'assessment-key',
    acknowledgeable: true,
    acknowledged: true,
    giftSetIds: ['40000000-0000-4000-8000-000000000001'],
  }],
  acknowledgementRequiredCount: 1,
  acknowledgementMissingCount: 0,
  blockingCount: 0,
  canProceed: true,
};
const snapshot = {
  sourceReleaseId: 'release-2026-12-31',
  sourceSnapshotDate: '2026-12-31',
  sourceCommitId: 'snapshot-commit-1',
  sourceSchemaVersion: '1',
  sourceProcessorVersion: 1,
  sourceRowSetFingerprint: 'source-rows',
  parserVersion: 7,
  processedAt: '2026-12-31T05:00:00.000Z',
  rowCount: 1,
  projectionFingerprint: 'projection',
};

const payload = model.buildHamperCommitPayload(context, stockReview, snapshot);
assert.equal(payload.customerId, null, 'initial route is the same Context with no Customer association');
assert.equal(payload.giftSets[0].physicalQuantity, 4);
assert.equal(payload.giftSets[0].lines[0].quantityPerHamper, 1);
assert.equal(payload.giftSets[0].lines[0].appliedUnitPrice, 0, 'zero VND remains a valid exact integer');
assert.equal(payload.stockEvidence.assessments[0].acknowledged, true);
assert.equal(payload.stockEvidence.assessments[0].shortageQuantity, 2);
assert.equal(JSON.stringify(payload).includes('0900000000'), false, 'Customer PII must not enter the local commit payload');
assert.deepEqual(payload, model.buildHamperCommitPayload(context, stockReview, snapshot),
  'frozen input creates the same payload across an idempotent retry');

assert.throws(() => model.buildHamperCommitPayload(
  context,
  { ...stockReview, canProceed: false, blockingCount: 1 },
  snapshot,
), /xác nhận đầy đủ ngoại lệ tồn/);

const invalidContext = structuredClone(context);
invalidContext.giftSets[0].lines[0].appliedUnitPrice = null;
assert.throws(() => model.buildHamperCommitPayload(invalidContext, stockReview, snapshot),
  /đơn giá an toàn/);

assert.throws(() => model.buildHamperCommitPayload(context, stockReview, {
  ...snapshot, sourceCommitId: '',
}), /provenance/);

console.log('HMP-R5 commit payload and stock evidence contract tests passed.');
