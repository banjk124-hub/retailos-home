import { supabaseClient } from '../../auth/services/supabaseClient';

export type HamperCustomerProfile = {
  id: string;
  customerName: string | null;
  customerPhone: string | null;
};

export type HamperCustomerDraft = {
  customerName: string;
  customerPhone: string | null;
};

export type HamperCustomerContextSummary = {
  contextId: string;
  contextLabel: string | null;
  requestedHamperQuantity: number | null;
  budgetPerHamper: number | null;
  giftSetCount: number;
  physicalHamperCount: number;
  productLineCount: number;
  revision: number;
  createdAt: string;
  updatedAt: string;
};

export type HamperReviewDestination =
  | { kind: 'new-context' }
  | { kind: 'supplement-select' }
  | { kind: 'supplement'; context: HamperCustomerContextSummary };

export type HamperReviewCustomerSelection =
  | { kind: 'none' }
  | { kind: 'existing'; customer: HamperCustomerProfile; destination: HamperReviewDestination | null }
  | { kind: 'new'; customerName: string; customerPhone: string };

function normalizeCustomerName(value: string | null | undefined): string {
  return (value ?? '').normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi-VN');
}

function normalizeCustomerPhone(value: string | null | undefined): string {
  return (value ?? '').replace(/\D/g, '');
}

/** Compare a re-entered Customer draft with the server profile during Save recovery. */
export function matchesHamperCustomerDraft(
  profile: HamperCustomerProfile | null,
  draft: HamperCustomerDraft,
): boolean {
  if (!profile) return false;
  const expectedName = normalizeCustomerName(draft.customerName);
  return expectedName.length > 0
    && normalizeCustomerName(profile.customerName) === expectedName
    && normalizeCustomerPhone(profile.customerPhone) === normalizeCustomerPhone(draft.customerPhone);
}

function parseCustomer(value: unknown): HamperCustomerProfile | null {
  if (!value || typeof value !== 'object') return null;
  const entry = value as Record<string, unknown>;
  if (typeof entry.id !== 'string' || !entry.id.trim()
    || (entry.customerName !== null && typeof entry.customerName !== 'string')
    || (entry.customerPhone !== null && typeof entry.customerPhone !== 'string')) return null;
  return {
    id: entry.id,
    customerName: entry.customerName,
    customerPhone: entry.customerPhone,
  };
}

/** Targeted employee lookup only. Results are held in component memory, never in IndexedDB. */
export async function searchHamperCustomers(query: string): Promise<HamperCustomerProfile[]> {
  const normalized = query.trim();
  if (normalized.length < 2) throw new Error('Nhập ít nhất 2 ký tự tên hoặc số điện thoại để tìm khách hàng.');
  if (!supabaseClient) throw new Error('Kết nối dữ liệu khách hàng chưa sẵn sàng.');

  const { data, error } = await supabaseClient.rpc('search_hamper_customers', { p_query: normalized });
  if (error) throw new Error(error.message || 'Không thể tìm khách hàng.');
  if (!data || typeof data !== 'object' || !Array.isArray((data as { customers?: unknown }).customers)) {
    throw new Error('Danh sách khách hàng trả về không đúng cấu trúc.');
  }
  const customers = (data as { customers: unknown[] }).customers.map(parseCustomer);
  if (customers.some((entry) => entry === null)) throw new Error('Có hồ sơ khách hàng chưa đủ dữ liệu xác minh.');
  return customers as HamperCustomerProfile[];
}

/** Read one selected Customer for an Edit Review; never used for the broad Picked List. */
export async function getHamperCustomer(customerId: string): Promise<HamperCustomerProfile | null> {
  if (!customerId.trim()) return null;
  if (!supabaseClient) throw new Error('Kết nối dữ liệu khách hàng chưa sẵn sàng.');
  const { data, error } = await supabaseClient.rpc('get_hamper_customer', { p_customer_id: customerId });
  if (error) throw new Error(error.message || 'Không thể đọc hồ sơ khách hàng.');
  if (data === null) return null;
  const customer = parseCustomer(data);
  if (!customer) throw new Error('Hồ sơ khách hàng trả về không đúng cấu trúc.');
  return customer;
}


function parseCustomerContext(value: unknown): HamperCustomerContextSummary | null {
  if (!value || typeof value !== 'object') return null;
  const entry = value as Partial<HamperCustomerContextSummary>;
  const nullableCount = (value: unknown) => value === null
    || (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0);
  if (typeof entry.contextId !== 'string' || !entry.contextId.trim()
    || (entry.contextLabel !== null && typeof entry.contextLabel !== 'string')
    || !nullableCount(entry.requestedHamperQuantity)
    || !nullableCount(entry.budgetPerHamper)
    || !Number.isSafeInteger(entry.giftSetCount) || (entry.giftSetCount ?? -1) < 1
    || !Number.isSafeInteger(entry.physicalHamperCount) || (entry.physicalHamperCount ?? -1) < 1
    || !Number.isSafeInteger(entry.productLineCount) || (entry.productLineCount ?? -1) < 1
    || !Number.isSafeInteger(entry.revision) || (entry.revision ?? 0) < 1
    || typeof entry.createdAt !== 'string' || !Number.isFinite(Date.parse(entry.createdAt))
    || typeof entry.updatedAt !== 'string' || !Number.isFinite(Date.parse(entry.updatedAt))) return null;
  return entry as HamperCustomerContextSummary;
}

/** Targeted, read-only list of supplement targets belonging to one selected Customer. */
export async function getHamperCustomerContexts(customerId: string): Promise<HamperCustomerContextSummary[]> {
  if (!customerId.trim()) throw new Error('Chưa chọn khách hàng để tải các đơn hiện có.');
  if (!supabaseClient) throw new Error('Kết nối dữ liệu khách hàng chưa sẵn sàng.');
  const { data, error } = await supabaseClient.rpc('get_hamper_customer_contexts', { p_customer_id: customerId });
  if (error) throw new Error(error.message || 'Không thể tải các đơn Hamper của khách hàng.');
  if (!data || typeof data !== 'object' || !Array.isArray((data as { contexts?: unknown }).contexts)) {
    throw new Error('Danh sách đơn Hamper của khách hàng trả về không đúng cấu trúc.');
  }
  const contexts = (data as { contexts: unknown[] }).contexts.map(parseCustomerContext);
  if (contexts.some((entry) => entry === null)) throw new Error('Có Context không đủ dữ liệu để xác minh.');
  const ids = new Set<string>();
  for (const entry of contexts as HamperCustomerContextSummary[]) {
    if (ids.has(entry.contextId)) throw new Error('Danh sách Context có phần tử trùng lặp.');
    ids.add(entry.contextId);
  }
  return contexts as HamperCustomerContextSummary[];
}


export type HamperCustomerDeletePreview = {
  customerId: string;
  customerName: string | null;
  customerPhone: string | null;
  contextCount: number;
  giftSetCount: number;
  productLineCount: number;
};

function parseCustomerDeletePreview(value: unknown): HamperCustomerDeletePreview | null {
  if (!value || typeof value !== 'object') return null;
  const entry = value as Partial<HamperCustomerDeletePreview>;
  if (typeof entry.customerId !== 'string' || !entry.customerId.trim()
    || (entry.customerName !== null && typeof entry.customerName !== 'string')
    || (entry.customerPhone !== null && typeof entry.customerPhone !== 'string')
    || !Number.isSafeInteger(entry.contextCount) || (entry.contextCount ?? -1) < 0
    || !Number.isSafeInteger(entry.giftSetCount) || (entry.giftSetCount ?? -1) < 0
    || !Number.isSafeInteger(entry.productLineCount) || (entry.productLineCount ?? -1) < 0) return null;
  return entry as HamperCustomerDeletePreview;
}

/** Preview the exact cascade scope immediately before the employee confirms deletion. */
export async function getHamperCustomerDeletePreview(customerId: string): Promise<HamperCustomerDeletePreview> {
  if (!customerId.trim()) throw new Error('Chưa chọn khách hàng để xem phạm vi xóa.');
  if (!supabaseClient) throw new Error('Kết nối dữ liệu khách hàng chưa sẵn sàng.');
  const { data, error } = await supabaseClient.rpc('get_hamper_customer_delete_preview', { p_customer_id: customerId });
  if (error) throw new Error(error.message || 'Không thể kiểm tra phạm vi xóa khách hàng.');
  const preview = parseCustomerDeletePreview(data);
  if (!preview) throw new Error('Phạm vi xóa khách hàng trả về không hợp lệ.');
  return preview;
}

function parseCustomerLifecycleReceipt(value: unknown, requestId: string, operation: string): Record<string, unknown> {
  if (!value || typeof value !== 'object') throw new Error('Máy chủ chưa trả về biên nhận thao tác khách hàng.');
  const receipt = value as Record<string, unknown>;
  if (receipt.requestId !== requestId || receipt.operation !== operation
    || typeof receipt.committedAt !== 'string' || !receipt.committedAt
    || typeof receipt.replayed !== 'boolean') {
    throw new Error('Biên nhận thao tác khách hàng không hợp lệ.');
  }
  return receipt;
}

/** Detach only one Context. The server checks the exact revision and emits a final invalidation. */
export async function detachHamperCustomer(
  requestId: string,
  contextId: string,
  expectedRevision: number,
): Promise<{ contextId: string; revision: number; replayed: boolean }> {
  if (!supabaseClient) throw new Error('Kết nối dữ liệu Hamper chưa sẵn sàng.');
  const { data, error } = await supabaseClient.rpc('detach_hamper_customer', {
    p_request_id: requestId,
    p_context_id: contextId,
    p_expected_revision: expectedRevision,
  });
  if (error) throw error;
  const receipt = parseCustomerLifecycleReceipt(data, requestId, 'detach_customer');
  if (receipt.contextId !== contextId || !Number.isSafeInteger(receipt.revision) || (receipt.revision as number) < 1) {
    throw new Error('Biên nhận gỡ khách hàng không đúng Context hoặc revision.');
  }
  return { contextId, revision: receipt.revision as number, replayed: receipt.replayed as boolean };
}

/** Delete one Customer and all of its Contexts only after the confirmed scope still matches. */
export async function deleteHamperCustomer(
  requestId: string,
  preview: HamperCustomerDeletePreview,
): Promise<{ customerId: string; contextCount: number; giftSetCount: number; productLineCount: number; replayed: boolean }> {
  if (!supabaseClient) throw new Error('Kết nối dữ liệu Hamper chưa sẵn sàng.');
  const { data, error } = await supabaseClient.rpc('delete_hamper_customer', {
    p_request_id: requestId,
    p_customer_id: preview.customerId,
    p_expected_context_count: preview.contextCount,
    p_expected_gift_set_count: preview.giftSetCount,
    p_expected_product_line_count: preview.productLineCount,
  });
  if (error) throw error;
  const receipt = parseCustomerLifecycleReceipt(data, requestId, 'delete_customer');
  if (receipt.customerId !== preview.customerId
    || receipt.contextCount !== preview.contextCount
    || receipt.giftSetCount !== preview.giftSetCount
    || receipt.productLineCount !== preview.productLineCount
    || typeof receipt.replayed !== 'boolean') {
    throw new Error('Biên nhận xóa khách hàng không khớp phạm vi đã xác nhận.');
  }
  return {
    customerId: preview.customerId,
    contextCount: preview.contextCount,
    giftSetCount: preview.giftSetCount,
    productLineCount: preview.productLineCount,
    replayed: receipt.replayed,
  };
}
