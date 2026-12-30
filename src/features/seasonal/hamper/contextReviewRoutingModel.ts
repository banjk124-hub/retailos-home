/**
 * Review-time optional Customer association and Context routing.
 *
 * A no-Customer Context is the default valid route. Customer identity is
 * optional and is never required to compose or commit a Hamper Context.
 * Customer PII is excluded from local Working State and IndexedDB.
 */
export type ReviewCustomerResolution =
  | { kind: 'none' }
  | { kind: 'unresolved'; reason: 'partial' | 'ambiguous' | 'lookup-unavailable' }
  | { kind: 'resolved'; customerId: string };

export type ReviewContextDestination =
  | { kind: 'new-context' }
  | {
      kind: 'supplement';
      contextId: string;
      customerId: string;
      expectedRevision: number;
    };

export type ReviewRoutingState = {
  customer: ReviewCustomerResolution;
  destination: ReviewContextDestination | null;
};

export type ReviewRoutingReadiness =
  | { ready: true; route: 'no-customer-new-context' | 'customer-new-context' | 'customer-supplement' }
  | { ready: false; reason: 'customer-resolution-required' | 'destination-required' | 'customer-destination-mismatch' };

export type EligibleReviewContext = {
  id: string;
  customerId: string;
  revision: number;
  eligible: boolean;
};

/** The default Review route requires no Customer input or lookup. */
export function createNoCustomerReviewRoutingState(): ReviewRoutingState {
  return { customer: { kind: 'none' }, destination: { kind: 'new-context' } };
}

/** Customer changes always clear the old destination; identity never implies append. */
export function setReviewCustomer(
  state: ReviewRoutingState,
  customer: ReviewCustomerResolution,
): ReviewRoutingState {
  return { customer, destination: null };
}

export function chooseNewReviewContext(state: ReviewRoutingState): ReviewRoutingState {
  if (state.customer.kind === 'unresolved') return state;
  return { ...state, destination: { kind: 'new-context' } };
}

/** Supplement requires a verified eligible Context belonging to the resolved Customer. */
export function chooseReviewSupplement(
  state: ReviewRoutingState,
  target: EligibleReviewContext,
): ReviewRoutingState {
  if (state.customer.kind !== 'resolved') return { ...state, destination: null };
  if (!state.customer.customerId.trim()
    || !target.eligible
    || !target.id.trim()
    || !target.customerId.trim()
    || !Number.isSafeInteger(target.revision)
    || target.revision < 0
    || target.customerId !== state.customer.customerId) {
    return { ...state, destination: null };
  }
  return {
    ...state,
    destination: {
      kind: 'supplement',
      contextId: target.id,
      customerId: target.customerId,
      expectedRevision: target.revision,
    },
  };
}

export function getReviewRoutingReadiness(state: ReviewRoutingState): ReviewRoutingReadiness {
  if (state.customer.kind === 'unresolved'
    || (state.customer.kind === 'resolved' && !state.customer.customerId.trim())) {
    return { ready: false, reason: 'customer-resolution-required' };
  }
  if (!state.destination) return { ready: false, reason: 'destination-required' };
  if (state.destination.kind === 'new-context') {
    return {
      ready: true,
      route: state.customer.kind === 'none' ? 'no-customer-new-context' : 'customer-new-context',
    };
  }
  if (state.customer.kind !== 'resolved'
    || !state.customer.customerId.trim()
    || !state.destination.contextId.trim()
    || !state.destination.customerId.trim()
    || !Number.isSafeInteger(state.destination.expectedRevision)
    || state.destination.expectedRevision < 0
    || state.destination.customerId !== state.customer.customerId) {
    return { ready: false, reason: 'customer-destination-mismatch' };
  }
  return { ready: true, route: 'customer-supplement' };
}
