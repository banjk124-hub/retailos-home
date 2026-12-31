import type { DisplayWorkingLine } from './displayHamperData';
import type { CompositionLine } from './compositionModel';
import { buildHamperWorkingContextReview, type ContextReviewProjection, type HamperGiftSetDraft, type HamperWorkingContextDraft } from './contextReviewModel';

/**
 * Local, unsaved Context aggregate. Each Gift Set owns its own physical count
 * and per-Hamper Product Lines. This module is deliberately persistence-free.
 */
export type DisplayGiftSetWorkingState = {
  id: string;
  name: string;
  physicalQuantity: number;
  budgetOverridePerHamper: number | null;
  lines: DisplayWorkingLine[];
};

export type DisplayContextWorkingSnapshot = {
  requestedHamperQuantity: number | null;
  budgetPerHamper: number | null;
  giftSets: DisplayGiftSetWorkingState[];
};

export type DisplayContextEditMetadata = {
  contextId: string;
  baseRevision: number;
  base: DisplayContextWorkingSnapshot;
};

export type DisplayContextSupplementMetadata = {
  contextId: string;
  customerId: string;
  baseRevision: number;
  contextLabel: string;
};

export type DisplayContextWorkingState = {
  id: string;
  requestedHamperQuantity: number | null;
  budgetPerHamper: number | null;
  activeGiftSetId: string | null;
  giftSets: DisplayGiftSetWorkingState[];
  /** Present only while editing an already committed Context. It contains no Customer PII. */
  edit?: DisplayContextEditMetadata;
  /** Explicit append target; the Customer ID is an opaque reference, not profile data. */
  supplement?: DisplayContextSupplementMetadata;
};

export type ContextWorkingCommandResult =
  | { ok: true; context: DisplayContextWorkingState }
  | { ok: false; reason: 'CONTEXT_ID_INVALID' | 'GIFT_SET_NOT_FOUND' | 'GIFT_SET_ID_DUPLICATE' | 'GIFT_SET_ID_INVALID' | 'GIFT_SET_NAME_INVALID' | 'GIFT_SET_QUANTITY_INVALID' | 'GIFT_SET_LAST_REMAINS' | 'LINE_ID_INVALID' | 'LINE_DUPLICATE' };

export function createDisplayContextWorkingState(id: string, firstGiftSetId: string, name = 'Hamper 1'): DisplayContextWorkingState {
  if (!id.trim() || !firstGiftSetId.trim()) throw new Error('Context và Gift Set phải có định danh ổn định.');
  return {
    id,
    requestedHamperQuantity: null,
    budgetPerHamper: null,
    activeGiftSetId: firstGiftSetId,
    giftSets: [{ id: firstGiftSetId, name, physicalQuantity: 1, budgetOverridePerHamper: null, lines: [] }],
  };
}

export function selectDisplayGiftSet(context: DisplayContextWorkingState, giftSetId: string): ContextWorkingCommandResult {
  if (!context.giftSets.some((giftSet) => giftSet.id === giftSetId)) return { ok: false, reason: 'GIFT_SET_NOT_FOUND' };
  return { ok: true, context: { ...context, activeGiftSetId: giftSetId } };
}

export function addDisplayGiftSet(
  context: DisplayContextWorkingState,
  giftSet: DisplayGiftSetWorkingState,
): ContextWorkingCommandResult {
  if (!context.id.trim()) return { ok: false, reason: 'CONTEXT_ID_INVALID' };
  if (!giftSet.id.trim()) return { ok: false, reason: 'GIFT_SET_ID_INVALID' };
  if (context.giftSets.some((entry) => entry.id === giftSet.id)) return { ok: false, reason: 'GIFT_SET_ID_DUPLICATE' };
  if (!giftSet.name.trim()) return { ok: false, reason: 'GIFT_SET_NAME_INVALID' };
  if (!Number.isSafeInteger(giftSet.physicalQuantity) || giftSet.physicalQuantity <= 0) return { ok: false, reason: 'GIFT_SET_QUANTITY_INVALID' };
  return { ok: true, context: { ...context, activeGiftSetId: giftSet.id, giftSets: [...context.giftSets, { ...giftSet, lines: [...giftSet.lines] }] } };
}

export function updateDisplayGiftSet(
  context: DisplayContextWorkingState,
  giftSetId: string,
  patch: Partial<Pick<DisplayGiftSetWorkingState, 'name' | 'physicalQuantity' | 'budgetOverridePerHamper'>>,
): ContextWorkingCommandResult {
  const index = context.giftSets.findIndex((giftSet) => giftSet.id === giftSetId);
  if (index < 0) return { ok: false, reason: 'GIFT_SET_NOT_FOUND' };
  if (patch.name !== undefined && !patch.name.trim()) return { ok: false, reason: 'GIFT_SET_NAME_INVALID' };
  if (patch.physicalQuantity !== undefined && (!Number.isSafeInteger(patch.physicalQuantity) || patch.physicalQuantity <= 0)) {
    return { ok: false, reason: 'GIFT_SET_QUANTITY_INVALID' };
  }
  const giftSets = context.giftSets.map((giftSet) => giftSet.id === giftSetId ? { ...giftSet, ...patch } : giftSet);
  return { ok: true, context: { ...context, giftSets } };
}

export function removeDisplayGiftSet(context: DisplayContextWorkingState, giftSetId: string): ContextWorkingCommandResult {
  if (!context.giftSets.some((giftSet) => giftSet.id === giftSetId)) return { ok: false, reason: 'GIFT_SET_NOT_FOUND' };
  if (context.giftSets.length === 1) return { ok: false, reason: 'GIFT_SET_LAST_REMAINS' };
  const giftSets = context.giftSets.filter((giftSet) => giftSet.id !== giftSetId);
  return { ok: true, context: {
    ...context,
    giftSets,
    activeGiftSetId: context.activeGiftSetId === giftSetId ? giftSets[0].id : context.activeGiftSetId,
  } };
}

export function addDisplayLineToGiftSet(
  context: DisplayContextWorkingState,
  giftSetId: string,
  line: DisplayWorkingLine,
): ContextWorkingCommandResult {
  const index = context.giftSets.findIndex((giftSet) => giftSet.id === giftSetId);
  if (index < 0) return { ok: false, reason: 'GIFT_SET_NOT_FOUND' };
  if (!line.rowId.trim()) return { ok: false, reason: 'LINE_ID_INVALID' };
  if (context.giftSets[index].lines.some((entry) => entry.rowId === line.rowId)) return { ok: false, reason: 'LINE_DUPLICATE' };
  const giftSets = context.giftSets.map((giftSet, i) => i === index ? { ...giftSet, lines: [...giftSet.lines, { ...line }] } : giftSet);
  return { ok: true, context: { ...context, giftSets } };
}

export function updateDisplayGiftSetLine(
  context: DisplayContextWorkingState,
  giftSetId: string,
  rowId: string,
  update: (line: DisplayWorkingLine) => DisplayWorkingLine,
): ContextWorkingCommandResult {
  const index = context.giftSets.findIndex((giftSet) => giftSet.id === giftSetId);
  if (index < 0) return { ok: false, reason: 'GIFT_SET_NOT_FOUND' };
  if (!context.giftSets[index].lines.some((line) => line.rowId === rowId)) return { ok: false, reason: 'LINE_ID_INVALID' };
  const giftSets = context.giftSets.map((giftSet, i) => i === index
    ? { ...giftSet, lines: giftSet.lines.map((line) => line.rowId === rowId ? update(line) : line) }
    : giftSet);
  return { ok: true, context: { ...context, giftSets } };
}

export function removeDisplayGiftSetLine(context: DisplayContextWorkingState, giftSetId: string, rowId: string): ContextWorkingCommandResult {
  const index = context.giftSets.findIndex((giftSet) => giftSet.id === giftSetId);
  if (index < 0) return { ok: false, reason: 'GIFT_SET_NOT_FOUND' };
  const giftSets = context.giftSets.map((giftSet, i) => i === index
    ? { ...giftSet, lines: giftSet.lines.filter((line) => line.rowId !== rowId) }
    : giftSet);
  return { ok: true, context: { ...context, giftSets } };
}

export function toHamperWorkingContextDraft(context: DisplayContextWorkingState): HamperWorkingContextDraft {
  const giftSets: HamperGiftSetDraft[] = context.giftSets.map((giftSet) => ({
    id: giftSet.id,
    name: giftSet.name,
    physicalQuantity: giftSet.physicalQuantity,
    budgetOverridePerHamper: giftSet.budgetOverridePerHamper,
    lines: giftSet.lines.map((line): CompositionLine => ({
      rowId: line.rowId, name: line.name, goldcode: line.goldcode, barcode: line.barcode,
      quantity: line.quantity, unitPrice: line.appliedUnitPrice,
      sourceFingerprint: line.sourceFingerprint,
      sourceStatus: line.sourceMissing ? 'unverified' : line.sourceChanged ? 'changed' : 'available',
    })),
  }));
  return { id: context.id, requestedHamperQuantity: context.requestedHamperQuantity, budgetPerHamper: context.budgetPerHamper, giftSets };
}

export function reviewDisplayContextWorkingState(context: DisplayContextWorkingState): ContextReviewProjection {
  return buildHamperWorkingContextReview(toHamperWorkingContextDraft(context));
}

/** Replace one Gift Set's complete working line collection immutably. */
export function replaceDisplayGiftSetLines(context: DisplayContextWorkingState, giftSetId: string, lines: readonly DisplayWorkingLine[]): ContextWorkingCommandResult {
  const index = context.giftSets.findIndex((giftSet) => giftSet.id === giftSetId);
  if (index < 0) return { ok: false, reason: 'GIFT_SET_NOT_FOUND' };
  const seen = new Set<string>();
  for (const line of lines) {
    if (!line.rowId.trim()) return { ok: false, reason: 'LINE_ID_INVALID' };
    if (seen.has(line.rowId)) return { ok: false, reason: 'LINE_DUPLICATE' };
    seen.add(line.rowId);
  }
  return { ok: true, context: { ...context, giftSets: context.giftSets.map((giftSet, i) => i === index ? { ...giftSet, lines: [...lines] } : giftSet) } };
}

/** Deterministic adapter for legacy flat sessions and interrupted checkpoints. */
export function createDisplayContextFromLines(contextId: string, giftSetId: string, lines: readonly DisplayWorkingLine[], name = 'Hamper 1'): DisplayContextWorkingState {
  return { ...createDisplayContextWorkingState(contextId, giftSetId, name), giftSets: [{ id: giftSetId, name, physicalQuantity: 1, budgetOverridePerHamper: null, lines: [...lines] }] };
}

/** Flattened compatibility projection; Context/Gift Set remains the source of truth. */
export function flattenDisplayContextLines(context: DisplayContextWorkingState): DisplayWorkingLine[] {
  return context.giftSets.flatMap((giftSet) => giftSet.lines.map((line) => ({ ...line })));
}
