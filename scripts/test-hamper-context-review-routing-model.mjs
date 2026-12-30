import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';

const source = fs.readFileSync('src/features/seasonal/hamper/contextReviewRoutingModel.ts', 'utf8');
const javascript = ts.transpile(source, { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 });
const model = await import('data:text/javascript;base64,' + Buffer.from(javascript).toString('base64'));

const noCustomer = model.createNoCustomerReviewRoutingState();
assert.deepEqual(model.getReviewRoutingReadiness(noCustomer), {
  ready: true,
  route: 'no-customer-new-context',
});
assert.equal(noCustomer.customer.kind, 'none');
assert.deepEqual(noCustomer.destination, { kind: 'new-context' });

const partial = model.setReviewCustomer(noCustomer, { kind: 'unresolved', reason: 'partial' });
assert.deepEqual(model.getReviewRoutingReadiness(partial), {
  ready: false,
  reason: 'customer-resolution-required',
});
assert.equal(partial.destination, null,
  'An explicitly started but incomplete optional identity attempt must not silently become a Customer association.');

const ambiguous = model.setReviewCustomer(noCustomer, { kind: 'unresolved', reason: 'ambiguous' });
assert.equal(model.getReviewRoutingReadiness(ambiguous).ready, false);

const unavailable = model.setReviewCustomer(noCustomer, { kind: 'unresolved', reason: 'lookup-unavailable' });
assert.equal(model.getReviewRoutingReadiness(unavailable).reason, 'customer-resolution-required');

const customerA = model.setReviewCustomer(noCustomer, { kind: 'resolved', customerId: 'customer-a' });
assert.deepEqual(model.getReviewRoutingReadiness(customerA), {
  ready: false,
  reason: 'destination-required',
}, 'Selecting a Customer must not automatically select a request destination.');

const emptyResolvedCustomer = model.setReviewCustomer(noCustomer, { kind: 'resolved', customerId: '   ' });
assert.deepEqual(model.getReviewRoutingReadiness(model.chooseNewReviewContext(emptyResolvedCustomer)), {
  ready: false,
  reason: 'customer-resolution-required',
}, 'An empty resolved Customer ID must not arm a Customer Context route.');

const newCustomerContext = model.chooseNewReviewContext(customerA);
assert.deepEqual(model.getReviewRoutingReadiness(newCustomerContext), {
  ready: true,
  route: 'customer-new-context',
});

const supplement = model.chooseReviewSupplement(customerA, {
  id: 'context-a', customerId: 'customer-a', revision: 7, eligible: true,
});
assert.deepEqual(model.getReviewRoutingReadiness(supplement), {
  ready: true,
  route: 'customer-supplement',
});
assert.deepEqual(supplement.destination, {
  kind: 'supplement', contextId: 'context-a', customerId: 'customer-a', expectedRevision: 7,
});

const ineligible = model.chooseReviewSupplement(customerA, {
  id: 'context-closed', customerId: 'customer-a', revision: 8, eligible: false,
});
assert.equal(ineligible.destination, null);

const foreignCustomerTarget = model.chooseReviewSupplement(customerA, {
  id: 'context-b', customerId: 'customer-b', revision: 3, eligible: true,
});
assert.equal(foreignCustomerTarget.destination, null);

const staleTarget = model.chooseReviewSupplement(supplement, {
  id: 'context-closed', customerId: 'customer-a', revision: 9, eligible: false,
});
assert.equal(staleTarget.destination, null);
assert.equal(model.getReviewRoutingReadiness(staleTarget).reason, 'destination-required');

const malformedRevision = model.chooseReviewSupplement(customerA, {
  id: 'context-c', customerId: 'customer-a', revision: -1, eligible: true,
});
assert.equal(malformedRevision.destination, null);

const changedCustomer = model.setReviewCustomer(supplement, { kind: 'resolved', customerId: 'customer-b' });
assert.equal(changedCustomer.destination, null);
assert.deepEqual(model.getReviewRoutingReadiness(changedCustomer), {
  ready: false,
  reason: 'destination-required',
});

const clearedCustomer = model.setReviewCustomer(supplement, { kind: 'none' });
assert.deepEqual(model.getReviewRoutingReadiness(clearedCustomer), {
  ready: false,
  reason: 'destination-required',
}, 'Clearing an optional Customer association requires explicit destination confirmation.');
assert.deepEqual(model.getReviewRoutingReadiness(model.chooseNewReviewContext(clearedCustomer)), {
  ready: true,
  route: 'no-customer-new-context',
});

assert.doesNotMatch(source, /phone|taxId|mst|customerName/i,
  'Review routing model must not retain Customer PII; it carries only opaque identity and destination metadata.');

console.log('HMP Review Routing Model: optional no-Customer route, unresolved optional identity, explicit destination, supplement eligibility, Customer switching and PII-free state passed.');
