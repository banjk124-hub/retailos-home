/**
 * Review-time Customer and destination routing.
 *
 * Customer identity and destination are transient Review decisions. They are
 * intentionally excluded from DisplayContextWorkingState and IndexedDB
 * Working Session records until the approved Customer privacy/retention and
 * authoritative persistence contracts exist.
 */
export type ReviewCustomerResolution =
  | { kind: 'anonymous' }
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
  | { ready: true; route: 'anonymous-new-context' | 'customer-new-context' | 'customer-supplement' }
  | { ready: false; reason: 'customer-resolution-required' | 'destination-required' | 'customer-destination-mismatch' };

export type EligibleReviewContext = {
  id: string;
  customerId: string;
  revision: number;
  eligible: boolean;
};

export function createAnonymousReviewRoutingState(): ReviewRoutingState {
  return { customer: { kind: 'anonymous' }, destination: { kind: 'new-context' } };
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
    // A rejected target selection must not leave an earlier destination armed.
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
      route: state.customer.kind === 'anonymous' ? 'anonymous-new-context' : 'customer-new-context',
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
