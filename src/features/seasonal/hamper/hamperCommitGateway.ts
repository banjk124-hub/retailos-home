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
  revision: number;
  giftSets: Array<{
    id: string;
    name: string;
    physicalQuantity: number;
    lines: Array<{
      id: string;
      catalogRowId: string;
      productName: string;
      quantityPerHamper: number;
      appliedUnitPrice: number;
    }>;
  }>;
  [key: string]: unknown;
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
  const rejectedCodes = new Set(['22000', '22023', '40001', '42501', 'P0002', '23514', '23505']);
  return new HamperCommitError(
    message,
    code && rejectedCodes.has(code) ? 'rejected' : 'unknown',
    code,
  );
}

/**
 * The same requestId and frozen payload must be reused after an uncertain
 * network outcome. A successful RPC is not shown as Saved until read-back
 * confirms the authoritative Context ID and revision.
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
    || !Number.isSafeInteger(receipt.revision) || (receipt.revision ?? 0) < 1
    || receipt.operation !== 'create' || receipt.requestId !== requestId) {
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
  if (!context || context.id !== receipt.contextId || context.revision !== receipt.revision
    || !Array.isArray(context.giftSets) || context.giftSets.length !== payload.giftSets.length) {
    throw new HamperCommitError(
      'Read-back chưa khớp với biên nhận Commit. Giữ nguyên Working Session và xác minh lại.',
      'unknown',
    );
  }

  return { receipt: receipt as HamperCommitReceipt, context };
}
