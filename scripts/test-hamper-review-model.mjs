import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const compositionSource = fs.readFileSync('src/features/seasonal/hamper/compositionModel.ts', 'utf8');
const reviewSource = fs.readFileSync('src/features/seasonal/hamper/reviewModel.ts', 'utf8');
const contextReviewSource = fs.readFileSync('src/features/seasonal/hamper/contextReviewModel.ts', 'utf8');
const compositionJavascript = ts.transpile(compositionSource, { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 });
const reviewJavascript = ts.transpile(reviewSource, { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 })
  .replace("import { summarizeComposition } from './compositionModel';", '');
const contextReviewJavascript = ts.transpile(contextReviewSource, { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 })
  .replace("import { buildReview } from './reviewModel';", '');
const stockReviewSource = fs.readFileSync('src/features/seasonal/hamper/contextStockReviewModel.ts', 'utf8');
const stockReviewJavascript = ts.transpile(stockReviewSource, { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 });
const javascript = compositionJavascript + '\n' + reviewJavascript + '\n' + contextReviewJavascript + '\n' + stockReviewJavascript;
const model = await import('data:text/javascript;base64,' + Buffer.from(javascript).toString('base64'));

const customerGatewaySource = fs.readFileSync('src/features/seasonal/hamper/hamperCustomerGateway.ts', 'utf8');
const customerGatewayJavascript = ts.transpile(customerGatewaySource, {
  module: ts.ModuleKind.ESNext,
  target: ts.ScriptTarget.ES2022,
}).replace("import { supabaseClient } from '../../auth/services/supabaseClient';", '');
const customerGateway = await import('data:text/javascript;base64,' + Buffer.from(customerGatewayJavascript).toString('base64'));
const savedCustomer = {
  id: 'customer-1',
  customerName: 'Nguyễn Văn An',
  customerPhone: '0912 345 678',
};
assert.equal(customerGateway.matchesHamperCustomerDraft(savedCustomer, {
  customerName: '  NGUYỄN   VĂN AN  ',
  customerPhone: '0912345678',
}), true, 'Equivalent re-entered name and phone match the saved Customer');
assert.equal(customerGateway.matchesHamperCustomerDraft(savedCustomer, {
  customerName: 'Nguyễn Văn Bình',
  customerPhone: '0912345678',
}), false, 'A different name must not be treated as the original Customer draft');
assert.equal(customerGateway.matchesHamperCustomerDraft(savedCustomer, {
  customerName: 'Nguyễn Văn An',
  customerPhone: '0999999999',
}), false, 'A different phone must not be treated as the original Customer draft');
assert.equal(customerGateway.matchesHamperCustomerDraft(null, {
  customerName: 'Nguyễn Văn An',
  customerPhone: '0912345678',
}), false, 'A missing saved Customer cannot confirm a retry');
console.log('HMP Customer retry identity comparison matrix passed.');

// Exercise the actual Save gateway contract with a deterministic RPC double.
// This verifies that a reused request key cannot confirm a different Customer draft.
const gatewaySource = fs.readFileSync('src/features/seasonal/hamper/hamperCommitGateway.ts', 'utf8');
const gatewayCalls = [];
let gatewayReceipt = {
  contextId: '60000000-0000-4000-8000-000000000001',
  revision: 1,
  operation: 'create',
  requestId: '70000000-0000-4000-8000-000000000001',
  committedAt: '2026-12-31T10:00:00.000Z',
  replayed: false,
  customerId: savedCustomer.id,
};
let gatewayCustomerProfile = { ...savedCustomer };
let gatewayCustomerReadError = null;
let gatewayContext = null;
const testSupabaseClient = {
  rpc: async (name, args) => {
    gatewayCalls.push({ name, args });
    if (name === 'save_hamper_context') return { data: gatewayReceipt, error: null };
    if (name === 'get_hamper_customer') {
      return gatewayCustomerReadError
        ? { data: null, error: gatewayCustomerReadError }
        : { data: gatewayCustomerProfile, error: null };
    }
    if (name === 'get_hamper_context') return { data: gatewayContext, error: null };
    throw new Error('Unexpected test RPC: ' + name);
  },
};
globalThis.__hamperGatewayTestBindings = {
  client: testSupabaseClient,
  getCustomer: async (customerId) => {
    const result = await testSupabaseClient.rpc('get_hamper_customer', { p_customer_id: customerId });
    if (result.error) throw result.error;
    return result.data;
  },
  matchesCustomerDraft: customerGateway.matchesHamperCustomerDraft,
};
const gatewayJavascript = ts.transpile(gatewaySource, {
  module: ts.ModuleKind.ESNext,
  target: ts.ScriptTarget.ES2022,
})
  .replace("import { supabaseClient } from '../../auth/services/supabaseClient';", 'const supabaseClient = globalThis.__hamperGatewayTestBindings.client;')
  .replace(
    "import { getHamperCustomer, matchesHamperCustomerDraft } from './hamperCustomerGateway';",
    "const getHamperCustomer = globalThis.__hamperGatewayTestBindings.getCustomer; const matchesHamperCustomerDraft = globalThis.__hamperGatewayTestBindings.matchesCustomerDraft;",
  );
const hamperCommitGateway = await import('data:text/javascript;base64,' + Buffer.from(gatewayJavascript).toString('base64'));
const commitPayload = {
  customerId: null,
  requestedHamperQuantity: 1,
  budgetPerHamper: 50000,
  stockEvidence: {
    snapshotReleaseId: 'release-2026-12-31',
    snapshotDate: '2026-12-31',
    assessments: [],
  },
  giftSets: [{
    id: '40000000-0000-4000-8000-000000000001',
    name: 'Bộ thử nghiệm',
    physicalQuantity: 1,
    budgetOverridePerHamper: null,
    sortOrder: 0,
    lines: [{
      id: '41000000-0000-4000-8000-000000000001',
      catalogRowId: 'row-1',
      sourceFingerprint: 'source-fingerprint-1',
      goldcode: '00012345',
      barcode: '8930000000000',
      productName: 'Sản phẩm thử nghiệm',
      quantityPerHamper: 1,
      appliedUnitPrice: 50000,
      regularUnitPrice: null,
      discountPercentage: null,
      rawDisplayPrice: '50000',
      promotionNote: null,
      pricePresentation: 'single',
    }],
  }],
};
gatewayContext = {
  id: gatewayReceipt.contextId,
  customerId: savedCustomer.id,
  requestedHamperQuantity: commitPayload.requestedHamperQuantity,
  budgetPerHamper: commitPayload.budgetPerHamper,
  revision: 1,
  stockEvidence: commitPayload.stockEvidence,
  createdAt: '2026-12-31T10:00:00.000Z',
  updatedAt: '2026-12-31T10:00:00.000Z',
  giftSets: commitPayload.giftSets.map((giftSet) => ({
    ...giftSet,
    lines: giftSet.lines.map((item) => ({
      ...item,
      snapshotReleaseId: commitPayload.stockEvidence.snapshotReleaseId,
      snapshotDate: commitPayload.stockEvidence.snapshotDate,
    })),
  })),
};
gatewayReceipt.context = gatewayContext;
const createCommand = { operation: 'create', contextId: null, expectedRevision: null };
const customerDraftA = { kind: 'new', customerName: 'Nguyễn Văn An', customerPhone: '0912 345 678' };
const firstSave = await hamperCommitGateway.saveHamperContext(
  gatewayReceipt.requestId, commitPayload, createCommand, customerDraftA,
);
assert.equal(firstSave.superseded, false);
assert.equal(firstSave.receipt.replayed, false);
assert.deepEqual(gatewayCalls.map((call) => call.name), [
  'save_hamper_context',
], 'The Save RPC returns its authoritative Context; no sequential read-back RPC is needed.');
assert.equal(firstSave.context?.id, gatewayReceipt.contextId);
assert.equal(firstSave.context?.revision, gatewayReceipt.revision);
assert.equal(gatewayCalls[0].args.p_payload.customer.customerName, customerDraftA.customerName);
assert.equal(gatewayCalls[0].args.p_payload.customer.customerPhone, customerDraftA.customerPhone);

// Server idempotency intentionally excludes Customer PII, so a retry may receive
// the first receipt. The client must read the saved profile before confirming it.
gatewayCalls.length = 0;
gatewayReceipt = { ...gatewayReceipt, replayed: true };
const customerDraftB = { kind: 'new', customerName: 'Nguyễn Văn An', customerPhone: '0999 999 999' };
await assert.rejects(
  hamperCommitGateway.saveHamperContext(gatewayReceipt.requestId, commitPayload, createCommand, customerDraftB),
  (error) => error?.code === 'CUSTOMER_REPLAY_IDENTITY_MISMATCH' && error?.outcome === 'unknown',
);
assert.deepEqual(gatewayCalls.map((call) => call.name), ['save_hamper_context', 'get_hamper_customer']);
assert.equal(gatewayCalls[0].args.p_request_id, gatewayReceipt.requestId, 'Retry retains the original idempotency key');

// An unavailable profile read-back must remain unknown and must not read the
// aggregate as if the different Customer identity had been verified.
gatewayCalls.length = 0;
gatewayCustomerReadError = { message: 'temporary network failure' };
await assert.rejects(
  hamperCommitGateway.saveHamperContext(gatewayReceipt.requestId, commitPayload, createCommand, customerDraftA),
  (error) => error?.code === 'CUSTOMER_READ_BACK_UNAVAILABLE' && error?.outcome === 'unknown',
);
assert.deepEqual(gatewayCalls.map((call) => call.name), ['save_hamper_context', 'get_hamper_customer']);
delete globalThis.__hamperGatewayTestBindings;
console.log('HMP Customer Save and idempotent recovery gateway contract passed.');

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
for (const unitPrice of [null, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, Number.NaN, Number.POSITIVE_INFINITY]) {
  const result = model.buildReview([line({ unitPrice })]);
  assert.ok(result.issues.some((entry) => entry.code === 'PRICE_UNRESOLVED'));
  assert.equal(result.summary.total, null);
}
for (const quantity of [0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
  const result = model.buildReview([line({ quantity })]);
  assert.ok(result.issues.some((entry) => entry.code === 'QUANTITY_INVALID'));
  assert.equal(result.summary.total, null);
}

// Legacy collection state is read-compatible input only; Review must ignore it.
const collection = model.buildReview([line({ collectionState: 'needs-resolution' })]);
assert.equal(collection.blockingCount, 0);
assert.equal(collection.warningCount, 0);
assert.equal(collection.isLocallyReviewable, true);
assert.equal(collection.summary.total, 20000);
assert.equal(Object.hasOwn(collection.lines[0], 'collectionState'), false);
assert.equal(collection.issues.some((entry) => entry.code === 'COLLECTION_NEEDS_RESOLUTION'), false);

// Mixed issues are independently reported and retain stable product identity.
const mixed = model.buildReview([
  line({ rowId: 'a', sourceStatus: 'ambiguous', unitPrice: null }),
  line({ rowId: 'b', collectionState: 'needs-resolution' }),
]);
assert.equal(mixed.blockingCount, 2);
assert.equal(mixed.warningCount, 0);
assert.ok(mixed.issues.some((entry) => entry.rowId === 'a' && entry.code === 'IDENTITY_AMBIGUOUS'));
assert.ok(mixed.issues.some((entry) => entry.rowId === 'a' && entry.code === 'PRICE_UNRESOLVED'));
assert.equal(mixed.issues.some((entry) => entry.rowId === 'b' && entry.code === 'COLLECTION_NEEDS_RESOLUTION'), false);
assert.equal(Object.hasOwn(mixed.lines[1], 'collectionState'), false);

const empty = model.buildReview([]);
assert.equal(empty.summary.total, null);
assert.equal(empty.issues[0].code, 'COMPOSITION_EMPTY');
assert.equal(empty.isLocallyReviewable, false);


const contextReview = model.buildHamperWorkingContextReview({
  id: 'working-context-1',
  requestedHamperQuantity: 6,
  budgetPerHamper: 50000,
  giftSets: [
    {
      id: 'gift-set-a', name: 'Set A', physicalQuantity: 3, budgetOverridePerHamper: null,
      lines: [
        line({ rowId: 'p1', goldcode: '000101', barcode: '893101', quantity: 2, unitPrice: 10000 }),
        line({ rowId: 'p2', goldcode: '000202', barcode: '893202', quantity: 1, unitPrice: 5000 }),
      ],
    },
    {
      id: 'gift-set-b', name: 'Set B', physicalQuantity: 2, budgetOverridePerHamper: 30000,
      lines: [line({ rowId: 'p1', goldcode: '000101', barcode: '893101', quantity: 1, unitPrice: 10000 })],
    },
  ],
});
assert.equal(contextReview.summary.giftSetCount, 2);
assert.equal(contextReview.summary.physicalHamperCount, 5);
assert.equal(contextReview.summary.requestedHamperQuantity, 6);
assert.equal(contextReview.summary.quantityVariance, -1);
assert.equal(contextReview.summary.itemCount, 11);
assert.equal(contextReview.summary.lineCount, 3);
assert.equal(contextReview.summary.total, 95000);
assert.equal(contextReview.giftSets[0].extendedTotal, 75000);
assert.equal(contextReview.giftSets[1].extendedTotal, 20000);
assert.equal(contextReview.giftSets[0].effectiveBudgetPerHamper, 50000);
assert.equal(contextReview.giftSets[1].effectiveBudgetPerHamper, 30000);
assert.equal(contextReview.productDemand.find((item) => item.rowId === 'p1')?.requiredQuantity, 8);
assert.equal(contextReview.productDemand.find((item) => item.rowId === 'p2')?.requiredQuantity, 3);
assert.equal(contextReview.isLocallyReviewable, true);
assert.equal(contextReview.giftSets.length, 2, 'Gift Sets remain distinct; only product demand aggregates.');

const singleGiftSet = model.buildSingleGiftSetWorkingDraftReview([line()]);
assert.equal(singleGiftSet.summary.giftSetCount, 1);
assert.equal(singleGiftSet.summary.physicalHamperCount, 1);
assert.equal(singleGiftSet.summary.total, 20000);
assert.equal(singleGiftSet.giftSets[0].lines[0].requiredQuantity, 2);

const invalidGiftSetCount = model.buildHamperWorkingContextReview({
  id: 'working-context-invalid',
  requestedHamperQuantity: null,
  budgetPerHamper: null,
  giftSets: [{ id: 'bad-set', name: 'Set lỗi', physicalQuantity: 0, budgetOverridePerHamper: null, lines: [line()] }],
});
assert.ok(invalidGiftSetCount.issues.some((entry) => entry.code === 'GIFT_SET_QUANTITY_INVALID' && entry.severity === 'blocking'));
assert.equal(invalidGiftSetCount.isLocallyReviewable, false);

const invalidRequest = model.buildHamperWorkingContextReview({
  id: 'working-context-invalid-request',
  requestedHamperQuantity: 1.5,
  budgetPerHamper: 50000.5,
  giftSets: [{ id: 'set', name: 'Set', physicalQuantity: 1, budgetOverridePerHamper: null, lines: [line()] }],
});
assert.ok(invalidRequest.issues.some((entry) => entry.code === 'REQUESTED_QUANTITY_INVALID'));
assert.ok(invalidRequest.issues.some((entry) => entry.code === 'BUDGET_INVALID'));
assert.equal(invalidRequest.isLocallyReviewable, false);

const identityConflict = model.buildHamperWorkingContextReview({
  id: 'working-context-conflict',
  requestedHamperQuantity: null,
  budgetPerHamper: null,
  giftSets: [
    { id: 'set-a', name: 'Set A', physicalQuantity: 1, budgetOverridePerHamper: null, lines: [line({ rowId: 'same-row', goldcode: '0001', barcode: '8931' })] },
    { id: 'set-b', name: 'Set B', physicalQuantity: 1, budgetOverridePerHamper: null, lines: [line({ rowId: 'same-row', goldcode: '0002', barcode: '8932' })] },
  ],
});
assert.ok(identityConflict.issues.some((entry) => entry.code === 'PRODUCT_IDENTITY_CONFLICT' && entry.severity === 'blocking'));
assert.equal(identityConflict.productDemand.find((item) => item.rowId === 'same-row')?.requiredQuantity, null);

const emptyContext = model.buildHamperWorkingContextReview({
  id: 'empty-context', requestedHamperQuantity: null, budgetPerHamper: null, giftSets: [],
});
assert.ok(emptyContext.issues.some((entry) => entry.code === 'CONTEXT_EMPTY' && entry.severity === 'info'));
assert.equal(emptyContext.isLocallyReviewable, false);

console.log('HMP-NEXT-02 Review and Context/Gift Set projection matrix passed.');

const presentation = fs.readFileSync('src/features/seasonal/hamper/DisplayHamperPresentation.tsx', 'utf8');
const workspace = fs.readFileSync('src/features/seasonal/hamper/DisplayHamperWorkspace.tsx', 'utf8');
assert.match(presentation, /DisplayHamperDecisionPresentation platform=\{platform\} kind="review"/);
assert.match(presentation, /reviewProjection\.summary/);
assert.match(presentation, /reviewProjection\.issues\.map/);
assert.match(presentation, /stockReview\.assessments\.map/);
assert.match(presentation, /onAcknowledgeStockException/);
assert.match(workspace, /assessContextStock/);

assert.match(presentation, /onBackdropDismiss=\{\(\) => void closeReview\(\)\}/);
assert.match(workspace, /reviewDisplayContextWorkingState\(workingContext/);
assert.match(workspace, /flattenDisplayContextLines\(workingContext\)/);
assert.match(workspace, /reviewProjection=\{reviewProjection\}/);
assert.doesNotMatch(presentation.slice(presentation.indexOf('{reviewOpen &&'), presentation.indexOf('{exitPrompt &&')), /fetch\(|supabase|GenUI\./i);
assert.match(presentation, /onCommit/);
assert.match(presentation, /Lưu Hamper/);
assert.match(presentation, /Kiểm tra lần lưu trước/);
assert.match(workspace, /saveHamperContext/);
const commitGateway = fs.readFileSync('src/features/seasonal/hamper/hamperCommitGateway.ts', 'utf8');
assert.match(commitGateway, /getHamperCustomer, matchesHamperCustomerDraft/);
assert.match(commitGateway, /CUSTOMER_REPLAY_IDENTITY_MISMATCH/);
assert.match(commitGateway, /CUSTOMER_READ_BACK_UNAVAILABLE/);
console.log('HMP-NEXT-02 existing modal choreography boundary and projection-only rendering contract passed.');

const overflowReview = model.buildReview([line({ unitPrice: Number.MAX_SAFE_INTEGER, quantity: 2 })]);
assert.ok(overflowReview.issues.some((entry) => entry.code === 'TOTAL_OVERFLOW' && entry.severity === 'blocking'));
assert.equal(overflowReview.lines[0].lineTotal, null);
assert.equal(overflowReview.isLocallyReviewable, false);

const demand = contextReview.productDemand;
const stockSnapshot = {
  provenance: {
    sourceReleaseId: 'release-2026-12-25',
    sourceSnapshotDate: '2026-12-25',
    sourceCommitId: 'seasonal-commit-2026-12-25',
    sourceSchemaVersion: '1',
    sourceProcessorVersion: 1,
    sourceRowSetFingerprint: 'seasonal-rowset-fingerprint',
    parserVersion: 1,
    processedAt: '2026-12-25T08:00:00.000Z',
    rowCount: 2,
    projectionFingerprint: 'display-projection-fingerprint',
  },
  rows: [
    { rowId: 'p1', sourceFingerprint: 'fp-1', stock: 8 },
    { rowId: 'p2', sourceFingerprint: 'fp-1', stock: 0 },
  ],
};
const stockBeforeAck = model.assessContextStock(demand, stockSnapshot);
assert.equal(stockBeforeAck.assessments.find((item) => item.rowId === 'p1')?.state, 'sufficient');
assert.equal(stockBeforeAck.assessments.find((item) => item.rowId === 'p1')?.snapshotSourceFingerprint, 'fp-1');
assert.equal(stockBeforeAck.assessments.find((item) => item.rowId === 'p2')?.state, 'shortage');
assert.equal(stockBeforeAck.assessments.find((item) => item.rowId === 'p2')?.shortageQuantity, 3);
assert.equal(stockBeforeAck.acknowledgementMissingCount, 1);
assert.equal(stockBeforeAck.canProceed, false);
const shortageAssessment = stockBeforeAck.assessments.find((item) => item.rowId === 'p2');
assert.ok(shortageAssessment?.assessmentKey);
const stockAfterAck = model.assessContextStock(demand, stockSnapshot, [{ assessmentKey: shortageAssessment.assessmentKey }]);
assert.equal(stockAfterAck.acknowledgementMissingCount, 0);
assert.equal(stockAfterAck.canProceed, true);
// Any change in required demand, source identity or exact snapshot invalidates the acknowledgement.
const changedDemand = demand.map((item) => item.rowId === 'p2' ? { ...item, requiredQuantity: 4 } : item);
assert.equal(model.assessContextStock(changedDemand, stockSnapshot, [{ assessmentKey: shortageAssessment.assessmentKey }]).canProceed, false);
const changedSnapshot = {
  ...stockSnapshot,
  provenance: { ...stockSnapshot.provenance, sourceReleaseId: 'release-2026-12-26' },
};
assert.equal(model.assessContextStock(demand, changedSnapshot, [{ assessmentKey: shortageAssessment.assessmentKey }]).canProceed, false);
const provenanceChanges = [
  ['sourceSnapshotDate', '2026-12-26'],
  ['sourceCommitId', 'seasonal-commit-2026-12-26'],
  ['sourceSchemaVersion', '2'],
  ['sourceProcessorVersion', 2],
  ['sourceRowSetFingerprint', 'seasonal-rowset-fingerprint-v2'],
  ['parserVersion', 2],
  ['processedAt', '2026-12-26T08:00:00.000Z'],
  ['projectionFingerprint', 'display-projection-fingerprint-v2'],
];
for (const [field, value] of provenanceChanges) {
  const changed = {
    ...stockSnapshot,
    provenance: { ...stockSnapshot.provenance, [field]: value },
  };
  const reassessed = model.assessContextStock(demand, changed, [{ assessmentKey: shortageAssessment.assessmentKey }])
    .assessments.find((item) => item.rowId === 'p2');
  assert.notEqual(reassessed?.assessmentKey, shortageAssessment.assessmentKey, field + ' must invalidate stock acknowledgement');
  assert.equal(reassessed?.acknowledged, false, field + ' must not retain stale stock acknowledgement');
}
const rowCountChanged = {
  ...stockSnapshot,
  provenance: { ...stockSnapshot.provenance, rowCount: 3, projectionFingerprint: 'display-projection-with-third-row' },
  rows: [...stockSnapshot.rows, { rowId: 'p3', sourceFingerprint: 'fp-3', stock: 5 }],
};
const rowCountReassessment = model.assessContextStock(demand, rowCountChanged, [{ assessmentKey: shortageAssessment.assessmentKey }])
  .assessments.find((item) => item.rowId === 'p2');
assert.notEqual(rowCountReassessment?.assessmentKey, shortageAssessment.assessmentKey, 'rowCount/projection identity must invalidate stock acknowledgement');
assert.equal(rowCountReassessment?.acknowledged, false);
const changedSource = stockSnapshot.rows.map((row) => row.rowId === 'p2' ? { ...row, sourceFingerprint: 'fp-stale' } : row);
assert.equal(model.assessContextStock(demand, { ...stockSnapshot, rows: changedSource }, [{ assessmentKey: shortageAssessment.assessmentKey }]).canProceed, false);
const unknownSnapshot = { ...stockSnapshot, rows: stockSnapshot.rows.map((row) => row.rowId === 'p2' ? { ...row, stock: null } : row) };
const unknown = model.assessContextStock(demand, unknownSnapshot);
assert.equal(unknown.assessments.find((item) => item.rowId === 'p2')?.state, 'unknown');
assert.equal(unknown.acknowledgementMissingCount, 1);
const noSnapshot = model.assessContextStock(demand, null);
assert.equal(noSnapshot.canProceed, false, 'No exact snapshot means no acknowledgement can be accepted.');
assert.equal(noSnapshot.assessments.find((item) => item.rowId === 'p2')?.acknowledgeable, false);
const identityConflictDemand = identityConflict.productDemand;
const duplicateIdentitySnapshot = {
  ...stockSnapshot,
  provenance: { ...stockSnapshot.provenance, rowCount: 3, projectionFingerprint: 'display-projection-with-duplicate-row' },
  rows: [...stockSnapshot.rows, { ...stockSnapshot.rows[0] }],
};
const duplicateIdentityReview = model.assessContextStock(demand, duplicateIdentitySnapshot);
assert.equal(duplicateIdentityReview.assessments.find((item) => item.rowId === 'p1')?.state, 'not-attributable');
assert.equal(duplicateIdentityReview.assessments.find((item) => item.rowId === 'p1')?.acknowledgeable, false);
assert.equal(duplicateIdentityReview.canProceed, false, 'Duplicate source row identity cannot be acknowledged as a stock exception.');

// The actual source fingerprint in the evaluated snapshot is part of the acknowledgement identity.
const mismatchA = { ...stockSnapshot, rows: stockSnapshot.rows.map((row) => row.rowId === 'p2'
  ? { ...row, sourceFingerprint: 'fp-observed-A', stock: null } : row) };
const mismatchAssessmentA = model.assessContextStock(demand, mismatchA).assessments.find((item) => item.rowId === 'p2');
assert.equal(mismatchAssessmentA?.state, 'unknown');
assert.ok(mismatchAssessmentA?.assessmentKey);
const mismatchAcceptedKey = mismatchAssessmentA?.assessmentKey;
assert.ok(mismatchAcceptedKey);
const mismatchAccepted = [{ assessmentKey: mismatchAcceptedKey }];
assert.equal(model.assessContextStock(demand, mismatchA, mismatchAccepted).assessments.find((item) => item.rowId === 'p2')?.acknowledged, true);
const mismatchB = { ...mismatchA, rows: mismatchA.rows.map((row) => row.rowId === 'p2'
  ? { ...row, sourceFingerprint: 'fp-observed-B' } : row) };
const mismatchAssessmentB = model.assessContextStock(demand, mismatchB, mismatchAccepted).assessments.find((item) => item.rowId === 'p2');
assert.notEqual(mismatchAssessmentB?.assessmentKey, mismatchAssessmentA?.assessmentKey);
assert.equal(mismatchAssessmentB?.acknowledged, false);

// Null and negative stock are distinct pieces of evidence, not one generic unknown.
const nullStockSnapshot = { ...stockSnapshot, rows: stockSnapshot.rows.map((row) => row.rowId === 'p2' ? { ...row, stock: null } : row) };
const nullStockAssessment = model.assessContextStock(demand, nullStockSnapshot).assessments.find((item) => item.rowId === 'p2');
const nullStockAcceptedKey = nullStockAssessment?.assessmentKey;
assert.ok(nullStockAcceptedKey);
const nullStockAccepted = [{ assessmentKey: nullStockAcceptedKey }];
assert.equal(model.assessContextStock(demand, nullStockSnapshot, nullStockAccepted).assessments.find((item) => item.rowId === 'p2')?.acknowledged, true);
const negativeStockSnapshot = { ...stockSnapshot, rows: stockSnapshot.rows.map((row) => row.rowId === 'p2' ? { ...row, stock: -1 } : row) };
const negativeStockAssessment = model.assessContextStock(demand, negativeStockSnapshot, nullStockAccepted).assessments.find((item) => item.rowId === 'p2');
assert.notEqual(negativeStockAssessment?.assessmentKey, nullStockAssessment?.assessmentKey);
assert.equal(negativeStockAssessment?.acknowledged, false);

// An identified row with no usable snapshot fingerprint cannot be acknowledged.
const blankFingerprintSnapshot = { ...stockSnapshot, rows: stockSnapshot.rows.map((row) => row.rowId === 'p2' ? { ...row, sourceFingerprint: '   ' } : row) };
const blankFingerprintAssessment = model.assessContextStock(demand, blankFingerprintSnapshot).assessments.find((item) => item.rowId === 'p2');
assert.equal(blankFingerprintAssessment?.state, 'not-attributable');
assert.equal(blankFingerprintAssessment?.acknowledgeable, false);

assert.equal(model.assessContextStock(identityConflictDemand, stockSnapshot).canProceed, false);
console.log('HMP Context stock assessment and exact-snapshot acknowledgement matrix passed.');

const displayWorkspaceCss = fs.readFileSync('src/features/seasonal/hamper/display-hamper-workspace.css', 'utf8');
const pickedListCss = fs.readFileSync('src/features/seasonal/hamper/HamperPickedList.css', 'utf8');
assert.match(displayWorkspaceCss, /\.display-hamper__review-validation-summary\s*\{/);
assert.match(displayWorkspaceCss, /\.display-hamper__review-gift-set\s*\{[^}]*background:/s);
assert.match(displayWorkspaceCss, /\.display-hamper__stock-review\s*\{[^}]*border:/s);
assert.match(displayWorkspaceCss, /\.display-hamper__commit-feedback\.is-error/);
assert.match(displayWorkspaceCss, /\.display-hamper__commit-feedback\.is-warning/);
assert.match(displayWorkspaceCss, /font-variant-numeric:\s*tabular-nums/);
assert.match(pickedListCss, /--picked-meta:\s*12px/);
assert.match(pickedListCss, /--picked-value:\s*16px/);
assert.match(pickedListCss, /\.hamper-picked-list__entry-copy\s*>\s*strong\s*\{[^}]*font-size:\s*15px/s);
assert.match(pickedListCss, /\.hamper-picked-list__line-price\s+strong\s*\{[^}]*font-size:\s*16px/s);
console.log('HMP Review and Picked List semantic visual hierarchy contracts passed.');

