import { supabaseClient } from '../../auth/services/supabaseClient';
import type { HamperCommitPayload } from './hamperCommitContract';
import { getHamperCustomer, matchesHamperCustomerDraft } from './hamperCustomerGateway';
import type { HamperReviewCustomerSelection } from './hamperCustomerGateway';

export type HamperCommitOperation = 'create' | 'supplement' | 'edit';

export type HamperCommitCommand = {
  operation: HamperCommitOperation;
  contextId: string | null;
  expectedRevision: number | null;
};

export type HamperCommitReceipt = {
  contextId: string;
  revision: number;
  operation: 'create' | 'supplement' | 'edit';
  requestId: string;
  committedAt: string;
  replayed: boolean;
  customerId?: string | null;
  /** Server-returned authoritative snapshot from the same Save RPC. */
  context?: HamperCommittedContext | null;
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

type HamperSaveStage = 'rpc' | 'customer_readback' | 'context_readback' | 'complete';

function reportHamperSaveTelemetry(input: {
  requestId: string;
  operation: HamperCommitOperation;
  stage: HamperSaveStage;
  elapsedMs: number;
  totalMs: number;
  result: 'ok' | 'error';
  errorCode?: string | null;
  setCount: number;
  lineCount: number;
  assessmentCount: number;
}): void {
  // No Customer PII, product names, phone numbers or business payloads in logs.
  const event = {
    requestId: input.requestId,
    operation: input.operation,
    stage: input.stage,
    elapsedMs: Math.round(input.elapsedMs * 10) / 10,
    totalMs: Math.round(input.totalMs * 10) / 10,
    result: input.result,
    errorCode: input.errorCode ?? null,
    setCount: input.setCount,
    lineCount: input.lineCount,
    assessmentCount: input.assessmentCount,
  };
  if (input.result === 'error') console.error('[hamper.save.telemetry]', event);
  else console.info('[hamper.save.telemetry]', event);
}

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

/** Resolve a potentially unknown Save using the actor-scoped idempotency receipt. */
export async function resolveHamperCommit(requestId: string): Promise<HamperCommitReceipt | null> {
  if (!supabaseClient) throw new HamperCommitError('Chưa cấu hình kết nối dữ liệu Hamper.', 'rejected', 'SUPABASE_NOT_CONFIGURED');
  if (!requestId.trim()) throw new HamperCommitError('Thiếu khóa xác minh yêu cầu Save.', 'rejected', 'REQUEST_ID_REQUIRED');
  try {
    const { data, error } = await supabaseClient.rpc('get_hamper_mutation_result', { p_request_id: requestId });
    if (error) throw classifyRpcError(error);
    if (data === null) return null;
    const receipt = data as Partial<HamperCommitReceipt> | null;
    if (!receipt || typeof receipt.contextId !== 'string' || !receipt.contextId
      || typeof receipt.revision !== 'number' || !Number.isSafeInteger(receipt.revision) || receipt.revision < 1
      || (receipt.operation !== 'create' && receipt.operation !== 'edit' && receipt.operation !== 'supplement')
      || receipt.requestId !== requestId
      || typeof receipt.committedAt !== 'string' || !receipt.committedAt
      || typeof receipt.replayed !== 'boolean'
      || (receipt.customerId !== undefined && receipt.customerId !== null && typeof receipt.customerId !== 'string')
      || (receipt.context !== undefined && receipt.context !== null && !isCommittedContext(receipt.context))) {
      throw new HamperCommitError('Biên nhận Save tra cứu được không hợp lệ.', 'unknown', 'INVALID_RESOLVED_RECEIPT');
    }
    return receipt as HamperCommitReceipt;
  } catch (error) {
    if (error instanceof HamperCommitError) throw error;
    throw new HamperCommitError(error instanceof Error ? error.message : 'Không thể tra cứu kết quả Save.', 'unknown');
  }
}

export type HamperGiftSetDeleteReceipt = {
  contextId: string;
  giftSetId: string;
  revision: number;
  contextDeleted: boolean;
  operation: 'delete_gift_set';
  requestId: string;
  committedAt: string;
  replayed: boolean;
};

function classifyRpcError(error: { code?: string; message?: string } | null | undefined): HamperCommitError {
  const code = typeof error?.code === 'string' ? error.code : null;
  const message = typeof error?.message === 'string' ? error.message : 'Không thể xác nhận kết quả lưu Hamper.';
  const rejectedCodes = new Set(['22003', '22023', '22P02', '40001', '42501', 'P0002', '23514', '23505', '55P03', '40P01', '57014']);
  return new HamperCommitError(message, code && rejectedCodes.has(code) ? 'rejected' : 'unknown', code);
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

function matchesSupplementStockEvidence(actual: unknown, expected: unknown): boolean {
  if (!actual || typeof actual !== 'object' || Array.isArray(actual)
    || !expected || typeof expected !== 'object' || Array.isArray(expected)) return false;
  const actualRecord = actual as Record<string, unknown>;
  const expectedRecord = expected as Record<string, unknown>;
  const actualAssessments = actualRecord.assessments;
  const expectedAssessments = expectedRecord.assessments;
  if (!Array.isArray(actualAssessments) || !Array.isArray(expectedAssessments)
    || actualAssessments.length < expectedAssessments.length) return false;
  const actualMetadata = { ...actualRecord };
  const expectedMetadata = { ...expectedRecord };
  delete actualMetadata.assessments;
  delete expectedMetadata.assessments;
  return canonicalJson(actualMetadata) === canonicalJson(expectedMetadata)
    && canonicalJson(actualAssessments.slice(-expectedAssessments.length)) === canonicalJson(expectedAssessments);
}

function isCommittedContext(value: unknown): value is HamperCommittedContext {
  if (!value || typeof value !== 'object') return false;
  const context = value as Partial<HamperCommittedContext>;
  return typeof context.id === 'string' && context.id.length > 0
    && (context.customerId === null || typeof context.customerId === 'string')
    && (context.requestedHamperQuantity === null
      || (typeof context.requestedHamperQuantity === 'number' && Number.isSafeInteger(context.requestedHamperQuantity)))
    && (context.budgetPerHamper === null
      || (typeof context.budgetPerHamper === 'number' && Number.isSafeInteger(context.budgetPerHamper)))
    && typeof context.revision === 'number' && Number.isSafeInteger(context.revision) && context.revision > 0
    && Array.isArray(context.giftSets)
    && context.giftSets.every((giftSet) => giftSet && typeof giftSet.id === 'string'
      && typeof giftSet.name === 'string' && Number.isSafeInteger(giftSet.physicalQuantity)
      && Array.isArray(giftSet.lines)
      && giftSet.lines.every((line) => line && typeof line.id === 'string'
        && typeof line.catalogRowId === 'string' && typeof line.productName === 'string'
        && Number.isSafeInteger(line.quantityPerHamper) && Number.isSafeInteger(line.appliedUnitPrice)));
}

function matchesCommittedPayload(
  context: HamperCommittedContext,
  payload: HamperCommitPayload,
  contextId: string,
  revision: number,
  expectedCustomerId: string | null,
  operation: HamperCommitOperation,
): boolean {
  if (context.id !== contextId || context.revision !== revision || context.customerId !== expectedCustomerId
    || (operation !== 'supplement'
      && (!sameNullableInteger(context.requestedHamperQuantity, payload.requestedHamperQuantity)
        || !sameNullableInteger(context.budgetPerHamper, payload.budgetPerHamper)))
    || (operation === 'supplement'
      ? !matchesSupplementStockEvidence(context.stockEvidence, payload.stockEvidence)
      : canonicalJson(context.stockEvidence) !== canonicalJson(payload.stockEvidence))
    || !Array.isArray(context.giftSets)
    || (operation === 'supplement'
      ? context.giftSets.length < payload.giftSets.length
      : context.giftSets.length !== payload.giftSets.length)) {
    return false;
  }

  const appendedOffset = operation === 'supplement' ? context.giftSets.length - payload.giftSets.length : 0;
  const sortOrderOffset = operation === 'supplement' && payload.giftSets.length > 0
    ? context.giftSets[appendedOffset].sortOrder - payload.giftSets[0].sortOrder
    : 0;

  for (let index = 0; index < payload.giftSets.length; index += 1) {
    const expectedSet = payload.giftSets[index];
    const actualSet = context.giftSets[appendedOffset + index];
    if (!actualSet || (expectedSet.id && actualSet.id !== expectedSet.id)
      || actualSet.name !== expectedSet.name
      || actualSet.physicalQuantity !== expectedSet.physicalQuantity
      || !sameNullableInteger(actualSet.budgetOverridePerHamper, expectedSet.budgetOverridePerHamper)
      || actualSet.sortOrder !== expectedSet.sortOrder + sortOrderOffset
      || !Array.isArray(actualSet.lines) || actualSet.lines.length !== expectedSet.lines.length) {
      return false;
    }

    const actualLines = new Map(actualSet.lines.map((line) => [line.catalogRowId, line]));
    if (actualLines.size !== expectedSet.lines.length) return false;
    for (const expectedLine of expectedSet.lines) {
      const actualLine = actualLines.get(expectedLine.catalogRowId);
      if (!actualLine || (expectedLine.id && actualLine.id !== expectedLine.id)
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

/** Return the current authoritative Context; null means a confirmed absence. */
export async function getHamperContext(contextId: string): Promise<HamperCommittedContext | null> {
  if (!supabaseClient) throw new HamperCommitError('Chưa cấu hình kết nối dữ liệu Hamper.', 'rejected', 'SUPABASE_NOT_CONFIGURED');
  if (!contextId.trim()) throw new HamperCommitError('Thiếu Context ID.', 'rejected', 'CONTEXT_ID_REQUIRED');
  try {
    const { data, error } = await supabaseClient.rpc('get_hamper_context', { p_context_id: contextId });
    if (error) {
      if (error.code === 'P0002') return null;
      throw error;
    }
    if (data === null) return null;
    if (!isCommittedContext(data)) {
      throw new HamperCommitError('Context đọc từ máy chủ không đúng cấu trúc.', 'unknown', 'INVALID_CONTEXT_READ');
    }
    return data;
  } catch (error) {
    if (error instanceof HamperCommitError) throw error;
    throw new HamperCommitError(
      error instanceof Error ? error.message : 'Không thể đọc Context từ dữ liệu chung.',
      'unknown',
    );
  }
}

/**
 * Save a complete Context aggregate. Create and edit share the same transaction,
 * idempotency and read-back contract; an edit always carries its expected revision.
 */
export async function saveHamperContext(
  requestId: string,
  payload: HamperCommitPayload,
  command: HamperCommitCommand = { operation: 'create', contextId: null, expectedRevision: null },
  customerSelection: HamperReviewCustomerSelection = { kind: 'none' },
): Promise<{
  receipt: HamperCommitReceipt;
  context: HamperCommittedContext | null;
  superseded: boolean;
}> {
  if (!supabaseClient) {
    throw new HamperCommitError('Chưa cấu hình kết nối dữ liệu Hamper.', 'rejected', 'SUPABASE_NOT_CONFIGURED');
  }
  const selectedCustomerId = customerSelection.kind === 'existing' ? customerSelection.customer.id : null;
  if ((payload.customerId ?? null) !== selectedCustomerId) {
    throw new HamperCommitError(
      'Customer đã chọn không khớp với tham chiếu được đóng băng trong yêu cầu Save.',
      'unknown',
      'CUSTOMER_INTENT_MISMATCH',
    );
  }
  if (command.operation === 'create') {
    if (command.contextId !== null || command.expectedRevision !== null) {
      throw new HamperCommitError('Lệnh tạo Context không được chứa target/revision.', 'rejected', 'INVALID_CREATE_COMMAND');
    }
    if (customerSelection.kind === 'existing' && customerSelection.destination?.kind !== 'new-context') {
      throw new HamperCommitError('Customer hiện có phải chọn rõ tạo Context mới hoặc bổ sung Context đích.', 'unknown', 'REVIEW_DESTINATION_REQUIRED');
    }
  } else if (!command.contextId || !Number.isSafeInteger(command.expectedRevision) || (command.expectedRevision ?? 0) < 1) {
    throw new HamperCommitError('Lệnh cập nhật/bổ sung cần Context ID và revision hiện tại.', 'rejected', 'CONTEXT_TARGET_REQUIRED');
  }
  if (command.operation === 'supplement') {
    if (customerSelection.kind !== 'existing'
      || customerSelection.destination?.kind !== 'supplement'
      || customerSelection.destination.context.contextId !== command.contextId) {
      throw new HamperCommitError('Customer hoặc Context đích của lệnh bổ sung không khớp với yêu cầu Save đang chờ.', 'unknown', 'SUPPLEMENT_DESTINATION_MISMATCH');
    }
  }

  const saveStartedAt = performance.now();
  const setCount = payload.giftSets.length;
  const lineCount = payload.giftSets.reduce((count, giftSet) => count + giftSet.lines.length, 0);
  const assessmentCount = Array.isArray(payload.stockEvidence.assessments) ? payload.stockEvidence.assessments.length : 0;
  let saveResult: unknown;
  const rpcStartedAt = performance.now();
  try {
    const { data, error } = await supabaseClient.rpc('save_hamper_context', {
      p_request_id: requestId,
      p_operation: command.operation,
      p_context_id: command.contextId,
      p_expected_revision: command.expectedRevision,
      p_payload: {
        ...payload,
        customerId: customerSelection.kind === 'existing' ? customerSelection.customer.id : null,
        ...(customerSelection.kind === 'new' ? {
          customer: {
            customerName: customerSelection.customerName.trim(),
            customerPhone: customerSelection.customerPhone.trim() || null,
          },
        } : {}),
      },
    });
    if (error) throw classifyRpcError(error);
    saveResult = data;
    reportHamperSaveTelemetry({
      requestId, operation: command.operation, stage: 'rpc',
      elapsedMs: performance.now() - rpcStartedAt, totalMs: performance.now() - saveStartedAt,
      result: 'ok', setCount, lineCount, assessmentCount,
    });
  } catch (error) {
    const classified = error instanceof HamperCommitError ? error : new HamperCommitError(
      error instanceof Error ? error.message : 'Mất kết nối khi lưu Hamper; chưa xác định kết quả.',
      'unknown',
    );
    reportHamperSaveTelemetry({
      requestId, operation: command.operation, stage: 'rpc',
      elapsedMs: performance.now() - rpcStartedAt, totalMs: performance.now() - saveStartedAt,
      result: 'error', errorCode: classified.code, setCount, lineCount, assessmentCount,
    });
    throw classified;
  }

  const receipt = saveResult as Partial<HamperCommitReceipt> | null;
  if (!receipt || typeof receipt.contextId !== 'string' || !receipt.contextId
    || typeof receipt.revision !== 'number' || !Number.isSafeInteger(receipt.revision) || receipt.revision < 1
    || receipt.operation !== command.operation || receipt.requestId !== requestId
    || typeof receipt.committedAt !== 'string' || !receipt.committedAt
    || typeof receipt.replayed !== 'boolean'
    || (receipt.customerId !== undefined && receipt.customerId !== null && typeof receipt.customerId !== 'string')
    || (receipt.context !== undefined && receipt.context !== null && !isCommittedContext(receipt.context))
    || (command.contextId !== null && receipt.contextId !== command.contextId)) {
    throw new HamperCommitError(
      'Máy chủ đã phản hồi nhưng biên nhận chưa đầy đủ. Hãy xác minh lại bằng chính yêu cầu lưu này.',
      'unknown',
    );
  }

  if (customerSelection.kind === 'new' && receipt.replayed) {
    // First execution created the Customer in the same transaction, so its
    // successful receipt is sufficient. Only a replay needs identity read-back
    // because Customer PII is intentionally excluded from the idempotency ledger.
    if (typeof receipt.customerId !== 'string' || !receipt.customerId) {
      throw new HamperCommitError(
        'Máy chủ chưa trả về mã khách hàng để kiểm tra lần lưu trước. Giữ nguyên nội dung và xác minh lại.',
        'unknown',
        'CUSTOMER_RECEIPT_ID_MISSING',
      );
    }
    const customerReadStartedAt = performance.now();
    let savedCustomer;
    try {
      savedCustomer = await getHamperCustomer(receipt.customerId);
      reportHamperSaveTelemetry({
        requestId, operation: command.operation, stage: 'customer_readback',
        elapsedMs: performance.now() - customerReadStartedAt, totalMs: performance.now() - saveStartedAt,
        result: 'ok', setCount, lineCount, assessmentCount,
      });
    } catch {
      reportHamperSaveTelemetry({
        requestId, operation: command.operation, stage: 'customer_readback',
        elapsedMs: performance.now() - customerReadStartedAt, totalMs: performance.now() - saveStartedAt,
        result: 'error', errorCode: 'CUSTOMER_READ_BACK_UNAVAILABLE', setCount, lineCount, assessmentCount,
      });
      throw new HamperCommitError(
        'Lần lưu trước đã được ghi nhận, nhưng chưa thể xác minh thông tin khách hàng. Hãy kiểm tra kết nối; không tạo đơn mới.',
        'unknown',
        'CUSTOMER_READ_BACK_UNAVAILABLE',
      );
    }
    if (!matchesHamperCustomerDraft(savedCustomer, {
      customerName: customerSelection.customerName,
      customerPhone: customerSelection.customerPhone || null,
    })) {
      throw new HamperCommitError(
        'Lần lưu trước đã gắn đơn với thông tin khách hàng khác. Đơn đã lưu vẫn được giữ nguyên; hãy mở danh sách để kiểm tra, không lưu lại.',
        'unknown',
        'CUSTOMER_REPLAY_IDENTITY_MISMATCH',
      );
    }
  }

  let context: HamperCommittedContext | null;
  if (receipt.context !== undefined) {
    context = receipt.context ?? null;
  } else {
    // Backward compatibility while an older API deployment is still active.
    const contextReadStartedAt = performance.now();
    try {
      context = await getHamperContext(receipt.contextId);
      reportHamperSaveTelemetry({
        requestId, operation: command.operation, stage: 'context_readback',
        elapsedMs: performance.now() - contextReadStartedAt, totalMs: performance.now() - saveStartedAt,
        result: 'ok', setCount, lineCount, assessmentCount,
      });
    } catch (error) {
      reportHamperSaveTelemetry({
        requestId, operation: command.operation, stage: 'context_readback',
        elapsedMs: performance.now() - contextReadStartedAt, totalMs: performance.now() - saveStartedAt,
        result: 'error', errorCode: error instanceof HamperCommitError ? error.code : null, setCount, lineCount, assessmentCount,
      });
      throw error;
    }
  }
  if (context && context.revision < receipt.revision) {
    throw new HamperCommitError(
      'Snapshot trả về cùng Save cũ hơn biên nhận commit. Giữ nguyên Working Session và xác minh lại.',
      'unknown',
      'READ_BACK_BEHIND_RECEIPT',
    );
  }
  if (context && context.revision === receipt.revision
    && !matchesCommittedPayload(context, payload, receipt.contextId, receipt.revision, receipt.customerId ?? null, command.operation)) {
    throw new HamperCommitError(
      'Snapshot trả về cùng Save không khớp đầy đủ với nội dung đã gửi. Giữ nguyên Working Session và xác minh lại.',
      'unknown',
      'READ_BACK_PAYLOAD_MISMATCH',
    );
  }

  // A later committed revision may supersede the exact payload before read-back.
  // The idempotency ledger receipt still proves that this request committed once;
  // do not turn a valid replay into an endless unknown state merely because the
  // authoritative Context has since advanced or was subsequently deleted.
  if (context && context.revision === receipt.revision
    && !matchesCommittedPayload(context, payload, receipt.contextId, receipt.revision, receipt.customerId ?? null, command.operation)) {
    throw new HamperCommitError(
      'Read-back cùng revision không khớp đầy đủ với nội dung đã gửi. Giữ nguyên Working Session và xác minh lại.',
      'unknown',
      'READ_BACK_PAYLOAD_MISMATCH',
    );
  }

  const superseded = !context || context.revision > receipt.revision;
  reportHamperSaveTelemetry({
    requestId, operation: command.operation, stage: 'complete',
    elapsedMs: performance.now() - saveStartedAt, totalMs: performance.now() - saveStartedAt,
    result: 'ok', setCount, lineCount, assessmentCount,
  });
  return { receipt: receipt as HamperCommitReceipt, context, superseded };
}

/** Immediate, confirmed deletion of one Gift Set; retry always reuses the same request key. */
export async function deleteHamperGiftSet(
  requestId: string,
  contextId: string,
  giftSetId: string,
  expectedRevision: number,
): Promise<{
  receipt: HamperGiftSetDeleteReceipt;
  context: HamperCommittedContext | null;
  superseded: boolean;
}> {
  if (!supabaseClient) {
    throw new HamperCommitError('Chưa cấu hình kết nối dữ liệu Hamper.', 'rejected', 'SUPABASE_NOT_CONFIGURED');
  }
  if (!requestId.trim() || !contextId.trim() || !giftSetId.trim()
    || !Number.isSafeInteger(expectedRevision) || expectedRevision < 1) {
    throw new HamperCommitError('Thông tin xóa Gift Set chưa hợp lệ.', 'rejected', 'DELETE_ARGUMENTS_INVALID');
  }

  let result: unknown;
  try {
    const { data, error } = await supabaseClient.rpc('delete_hamper_gift_set', {
      p_request_id: requestId,
      p_context_id: contextId,
      p_gift_set_id: giftSetId,
      p_expected_revision: expectedRevision,
    });
    if (error) throw classifyRpcError(error);
    result = data;
  } catch (error) {
    if (error instanceof HamperCommitError) throw error;
    throw new HamperCommitError(
      error instanceof Error ? error.message : 'Kết quả xóa Gift Set chưa xác định.',
      'unknown',
    );
  }

  const receipt = result as Partial<HamperGiftSetDeleteReceipt> | null;
  if (!receipt || receipt.contextId !== contextId || receipt.giftSetId !== giftSetId
    || typeof receipt.revision !== 'number' || !Number.isSafeInteger(receipt.revision) || receipt.revision < 1
    || receipt.operation !== 'delete_gift_set' || receipt.requestId !== requestId
    || typeof receipt.contextDeleted !== 'boolean'
    || typeof receipt.committedAt !== 'string' || !receipt.committedAt
    || typeof receipt.replayed !== 'boolean') {
    throw new HamperCommitError('Biên nhận xóa chưa đầy đủ; hãy xác minh lại bằng cùng request ID.', 'unknown');
  }

  const context = await getHamperContext(contextId);
  if (receipt.contextDeleted) {
    if (context !== null) {
      throw new HamperCommitError(
        'Biên nhận cho biết Context đã bị xóa nhưng snapshot đọc lại vẫn còn bản ghi.',
        'unknown',
      );
    }
    return { receipt: receipt as HamperGiftSetDeleteReceipt, context: null, superseded: false };
  }

  if (!context) {
    // Another committed operation removed the remaining Context after this
    // Gift Set delete. The idempotency receipt still proves this delete ran.
    return { receipt: receipt as HamperGiftSetDeleteReceipt, context: null, superseded: true };
  }
  if (context.revision < receipt.revision
    || (context.revision === receipt.revision && context.giftSets.some((giftSet) => giftSet.id === giftSetId))) {
    throw new HamperCommitError(
      'Read-back sau xóa chưa khớp. Không gửi yêu cầu xóa mới; hãy xác minh lại bằng cùng request ID.',
      'unknown',
    );
  }
  return {
    receipt: receipt as HamperGiftSetDeleteReceipt,
    context,
    superseded: context.revision > receipt.revision,
  };
}
