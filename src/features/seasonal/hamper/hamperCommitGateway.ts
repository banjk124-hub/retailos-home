import { supabaseClient } from '../../auth/services/supabaseClient';
import type { HamperCommitPayload } from './hamperCommitContract';

export type HamperCommitReceipt = {
  contextId: string;
  revision: number;
  operation: 'create' | 'supplement' | 'edit';
  requestId: string;
  committedAt: string;
  replayed: boolean;
};

export type HamperCommittedContext = {
  id: string;
  customerId: string | null;
  requestedHamperQuantity: number | null;
  budgetPerHamper: number | null;
  revision: number;
  stockEvidence: unknown;
  createdAt: string;
  updatedAt: string;
  giftSets: Array<{
    id: string;
    name: string;
    physicalQuantity: number;
    budgetOverridePerHamper: number | null;
    sortOrder: number;
    lines: Array<{
      id: string;
      catalogRowId: string;
      sourceFingerprint: string;
      goldcode: string;
      barcode: string;
      productName: string;
      quantityPerHamper: number;
      appliedUnitPrice: number;
      regularUnitPrice: number | null;
      discountPercentage: number | null;
      rawDisplayPrice: string;
      promotionNote: string | null;
      pricePresentation: string;
      snapshotReleaseId: string;
      snapshotDate: string;
    }>;
  }>;
};

export type HamperCommitOutcome = 'rejected' | 'unknown';

export class HamperCommitError extends Error {
  readonly outcome: HamperCommitOutcome;
  readonly code: string | null;

  constructor(message: string, outcome: HamperCommitOutcome, code: string | null = null) {
    super(message);
    this.name = 'HamperCommitError';
    this.outcome = outcome;
    this.code = code;
  }
}

function classifyRpcError(error: { code?: string; message?: string } | null | undefined): HamperCommitError {
  const code = typeof error?.code === 'string' ? error.code : null;
  const message = typeof error?.message === 'string' ? error.message : 'Không thể xác nhận kết quả lưu Hamper.';
  const rejectedCodes = new Set(['22000', '22003', '22023', '22P02', '40001', '42501', 'P0002', '23514', '23505']);
  return new HamperCommitError(
    message,
    code && rejectedCodes.has(code) ? 'rejected' : 'unknown',
    code,
  );
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(canonicalJson).join(',') + ']';
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return '{' + Object.keys(record).sort().map((key) => JSON.stringify(key) + ':' + canonicalJson(record[key])).join(',') + '}';
  }
  return JSON.stringify(value) ?? 'undefined';
}

function sameNullableInteger(actual: unknown, expected: number | null): boolean {
  return expected === null
    ? actual === null
    : typeof actual === 'number' && Number.isSafeInteger(actual) && actual === expected;
}

/** Verify the complete persisted aggregate, not only its Context ID and revision. */
function matchesCommittedPayload(
  context: HamperCommittedContext,
  payload: HamperCommitPayload,
  contextId: string,
  revision: number,
): boolean {
  if (context.id !== contextId || context.revision !== revision || context.customerId !== null
    || !sameNullableInteger(context.requestedHamperQuantity, payload.requestedHamperQuantity)
    || !sameNullableInteger(context.budgetPerHamper, payload.budgetPerHamper)
    || canonicalJson(context.stockEvidence) !== canonicalJson(payload.stockEvidence)
    || !Array.isArray(context.giftSets) || context.giftSets.length !== payload.giftSets.length) {
    return false;
  }

  for (let index = 0; index < payload.giftSets.length; index += 1) {
    const expectedSet = payload.giftSets[index];
    const actualSet = context.giftSets[index];
    if (!actualSet || actualSet.name !== expectedSet.name
      || actualSet.physicalQuantity !== expectedSet.physicalQuantity
      || !sameNullableInteger(actualSet.budgetOverridePerHamper, expectedSet.budgetOverridePerHamper)
      || actualSet.sortOrder !== expectedSet.sortOrder
      || !Array.isArray(actualSet.lines) || actualSet.lines.length !== expectedSet.lines.length) {
      return false;
    }

    const actualLines = new Map(actualSet.lines.map((line) => [line.catalogRowId, line]));
    if (actualLines.size !== expectedSet.lines.length) return false;
    for (const expectedLine of expectedSet.lines) {
      const actualLine = actualLines.get(expectedLine.catalogRowId);
      if (!actualLine
        || actualLine.sourceFingerprint !== expectedLine.sourceFingerprint
        || actualLine.goldcode !== expectedLine.goldcode
        || actualLine.barcode !== expectedLine.barcode
        || actualLine.productName !== expectedLine.productName
        || actualLine.quantityPerHamper !== expectedLine.quantityPerHamper
        || actualLine.appliedUnitPrice !== expectedLine.appliedUnitPrice
        || !sameNullableInteger(actualLine.regularUnitPrice, expectedLine.regularUnitPrice)
        || actualLine.discountPercentage !== expectedLine.discountPercentage
        || actualLine.rawDisplayPrice !== expectedLine.rawDisplayPrice
        || actualLine.promotionNote !== expectedLine.promotionNote
        || actualLine.pricePresentation !== expectedLine.pricePresentation
        || actualLine.snapshotReleaseId !== payload.stockEvidence.snapshotReleaseId
        || actualLine.snapshotDate !== payload.stockEvidence.snapshotDate) {
        return false;
      }
    }
  }
  return true;
}

/**
 * The same requestId and frozen payload must be reused after an uncertain
 * network outcome. Save is not shown as complete until all persisted content
 * is read back from the authoritative Context.
 */
export async function saveHamperContext(
  requestId: string,
  payload: HamperCommitPayload,
): Promise<{ receipt: HamperCommitReceipt; context: HamperCommittedContext }> {
  if (!supabaseClient) {
    throw new HamperCommitError('Chưa cấu hình kết nối dữ liệu Hamper.', 'rejected', 'SUPABASE_NOT_CONFIGURED');
  }

  let saveResult: unknown;
  try {
    const { data, error } = await supabaseClient.rpc('save_hamper_context', {
      p_request_id: requestId,
      p_operation: 'create',
      p_context_id: null,
      p_expected_revision: null,
      p_payload: payload,
    });
    if (error) throw classifyRpcError(error);
    saveResult = data;
  } catch (error) {
    if (error instanceof HamperCommitError) throw error;
    throw new HamperCommitError(
      error instanceof Error ? error.message : 'Mất kết nối khi lưu Hamper; chưa xác định kết quả.',
      'unknown',
    );
  }

  const receipt = saveResult as Partial<HamperCommitReceipt> | null;
  if (!receipt || typeof receipt.contextId !== 'string' || !receipt.contextId
    || typeof receipt.revision !== 'number' || !Number.isSafeInteger(receipt.revision) || receipt.revision < 1
    || receipt.operation !== 'create' || receipt.requestId !== requestId
    || typeof receipt.committedAt !== 'string' || !receipt.committedAt
    || typeof receipt.replayed !== 'boolean') {
    throw new HamperCommitError(
      'Máy chủ đã phản hồi nhưng biên nhận chưa đầy đủ. Hãy xác minh lại bằng chính yêu cầu lưu này.',
      'unknown',
    );
  }

  let readBack: unknown;
  try {
    const { data, error } = await supabaseClient.rpc('get_hamper_context', {
      p_context_id: receipt.contextId,
    });
    if (error) throw error;
    readBack = data;
  } catch (error) {
    throw new HamperCommitError(
      error instanceof Error ? error.message : 'Đã gửi Save nhưng chưa đọc xác minh được Context.',
      'unknown',
    );
  }

  const context = readBack as HamperCommittedContext | null;
  if (!context || !matchesCommittedPayload(context, payload, receipt.contextId, receipt.revision)) {
    throw new HamperCommitError(
      'Read-back không khớp đầy đủ với nội dung đã gửi. Giữ nguyên Working Session và xác minh lại.',
      'unknown',
    );
  }

  return { receipt: receipt as HamperCommitReceipt, context };
}
