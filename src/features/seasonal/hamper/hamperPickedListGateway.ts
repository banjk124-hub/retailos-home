import { supabaseClient } from '../../auth/services/supabaseClient';
import {
  getDisplayWorkingScopeId,
  readDisplayPickedContextCache,
  replaceDisplayPickedContextCache,
  upsertDisplayPickedContextCache,
  removeDisplayPickedContextCache,
  type DisplayPickedContextCacheRecord,
} from './displayHamperData';
import type { HamperCommittedContext } from './hamperCommitGateway';

export type HamperPickedListEntry = {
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
  customerAssociation: 'none' | 'associated';
  /** Employee-visible Customer summary; remains inside the existing Picked List snapshot/cache. */
  customer?: { id: string; customerName: string | null; customerPhone: string | null } | null;
  context: Omit<HamperCommittedContext, 'customerId'> & { customerId?: string | null };
};

export type HamperPickedListResult = {
  entries: HamperPickedListEntry[];
  source: 'server' | 'cache';
  verifiedAt: string;
  refreshError: string | null;
};

function isSafeNullableInteger(value: unknown): value is number | null {
  return value === null || (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0);
}

function parseEntry(value: unknown): HamperPickedListEntry | null {
  if (!value || typeof value !== 'object') return null;
  const entry = value as Partial<HamperPickedListEntry>;
  const context = entry.context as (Omit<HamperCommittedContext, 'customerId'> & { customerId?: unknown }) | undefined;
  const customerAssociation = entry.customerAssociation
    ?? (context?.customerId === null ? 'none' : typeof context?.customerId === 'string' ? 'associated' : null);
  if (typeof entry.contextId !== 'string' || !entry.contextId
    || (entry.contextLabel !== null && typeof entry.contextLabel !== 'string')
    || !isSafeNullableInteger(entry.requestedHamperQuantity)
    || !isSafeNullableInteger(entry.budgetPerHamper)
    || !Number.isSafeInteger(entry.giftSetCount) || (entry.giftSetCount ?? -1) < 1
    || !Number.isSafeInteger(entry.physicalHamperCount) || (entry.physicalHamperCount ?? -1) < 1
    || !Number.isSafeInteger(entry.productLineCount) || (entry.productLineCount ?? -1) < 1
    || !Number.isSafeInteger(entry.revision) || (entry.revision ?? 0) < 1
    || typeof entry.createdAt !== 'string' || !Number.isFinite(Date.parse(entry.createdAt))
    || typeof entry.updatedAt !== 'string' || !Number.isFinite(Date.parse(entry.updatedAt))
    || !context || context.id !== entry.contextId || context.revision !== entry.revision
    || (context.customerId !== undefined && context.customerId !== null
      && (typeof context.customerId !== 'string' || !context.customerId.trim()))
    || (customerAssociation !== 'none' && customerAssociation !== 'associated')
    || (context.customerId !== undefined && customerAssociation !== (context.customerId === null ? 'none' : 'associated'))
    || !Array.isArray(context.giftSets)
    || context.giftSets.length !== entry.giftSetCount) {
    return null;
  }

  if (context.giftSets.some((giftSet) => !giftSet
    || typeof giftSet.name !== 'string'
    || !Number.isSafeInteger(giftSet.physicalQuantity) || giftSet.physicalQuantity < 1
    || !Array.isArray(giftSet.lines) || giftSet.lines.length < 1
    || giftSet.lines.some((line) => !line || typeof line.catalogRowId !== 'string' || !line.catalogRowId
      || typeof line.productName !== 'string' || !line.productName
      || !Number.isSafeInteger(line.quantityPerHamper) || line.quantityPerHamper < 1
      || !Number.isSafeInteger(line.appliedUnitPrice) || line.appliedUnitPrice < 0))) {
    return null;
  }
  const physicalCount = context.giftSets.reduce((sum, giftSet) => sum + giftSet.physicalQuantity, 0);
  const lineCount = context.giftSets.reduce((sum, giftSet) => sum + giftSet.lines.length, 0);
  if (physicalCount !== entry.physicalHamperCount || lineCount !== entry.productLineCount) return null;
  const rawCustomer = (value as Record<string, unknown>).customer;
  let customer: HamperPickedListEntry['customer'] = null;
  if (rawCustomer !== undefined && rawCustomer !== null) {
    if (typeof rawCustomer !== 'object') return null;
    const profile = rawCustomer as Record<string, unknown>;
    if (typeof profile.id !== 'string' || !profile.id.trim()
      || (profile.customerName !== null && typeof profile.customerName !== 'string')
      || (profile.customerPhone !== null && typeof profile.customerPhone !== 'string')) return null;
    customer = {
      id: profile.id,
      customerName: profile.customerName,
      customerPhone: profile.customerPhone,
    };
  }
  if (customerAssociation === 'none' && customer !== null) return null;
  if (customer && context.customerId && customer.id !== context.customerId) return null;
  return { ...entry, customerAssociation, customer } as HamperPickedListEntry;
}

function parseList(value: unknown): HamperPickedListEntry[] {
  if (!value || typeof value !== 'object' || !Array.isArray((value as { contexts?: unknown }).contexts)) {
    throw new Error('Dữ liệu Picked Hamper từ máy chủ không đúng cấu trúc.');
  }
  const entries = (value as { contexts: unknown[] }).contexts.map(parseEntry);
  if (entries.some((entry) => entry === null)) {
    throw new Error('Picked Hamper chứa Context thiếu dữ liệu hoặc chưa được xác minh đầy đủ.');
  }
  const ids = new Set<string>();
  for (const entry of entries as HamperPickedListEntry[]) {
    if (ids.has(entry.contextId)) throw new Error('Picked Hamper có Context bị lặp.');
    ids.add(entry.contextId);
  }
  return entries as HamperPickedListEntry[];
}

function cacheRecords(entries: readonly HamperPickedListEntry[]): DisplayPickedContextCacheRecord<HamperPickedListEntry>[] {
  return entries.map((entry) => {
    // Persist the employee-visible Customer summary with its Context in the existing Picked List cache.
    const { customerId: _customerId, ...safeContext } = entry.context;
    return {
      contextId: entry.contextId,
      revision: entry.revision,
      updatedAt: entry.updatedAt,
      value: { ...entry, context: safeContext },
    };
  });
}

/** Read a valid last-known-good copy before a server refresh begins (PCR-01). */
export async function readCachedHamperPickedList(): Promise<HamperPickedListResult | null> {
  const userId = await getDisplayWorkingScopeId();
  if (!userId) return null;
  const cached = await readDisplayPickedContextCache<HamperPickedListEntry>(userId);
  if (!cached.verifiedAt) return null;
  const entries = cached.records.map((record) => {
    const parsed = parseEntry(record.value);
    if (!parsed || parsed.contextId !== record.contextId || parsed.revision !== record.revision
      || parsed.updatedAt !== record.updatedAt) {
      throw new Error('Bản danh sách đã lưu không còn khớp với lần xác nhận trước.');
    }
    return parsed;
  }).sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
  return { entries, source: 'cache', verifiedAt: cached.verifiedAt, refreshError: null };
}

/** Fetch and reconcile exactly one Context after a private Realtime invalidation. */
export async function fetchHamperPickedContext(
  contextId: string,
  expectedRevision: number,
): Promise<HamperPickedListEntry | null> {
  const totalStartedAt = performance.now();
  if (!supabaseClient) throw new Error('Kết nối dữ liệu chung chưa sẵn sàng.');
  if (!contextId.trim() || !Number.isSafeInteger(expectedRevision) || expectedRevision < 1) {
    throw new Error('Thông tin invalidation Context không hợp lệ.');
  }
  const userId = await getDisplayWorkingScopeId();
  if (!userId) throw new Error('Phiên nhân viên chưa sẵn sàng để đồng bộ Context Hamper.');

  const rpcStartedAt = performance.now();
  const { data, error } = await supabaseClient.rpc('get_hamper_picked_context', {
    p_context_id: contextId,
  });
  const rpcMs = performance.now() - rpcStartedAt;
  if (error) {
    if (error.code === 'P0002') {
      const cacheStartedAt = performance.now();
      await removeDisplayPickedContextCache(userId, contextId);
      console.info('[hamper.realtime.telemetry]', {
        contextId, expectedRevision, result: 'removed',
        rpcMs: Math.round(rpcMs * 10) / 10,
        cacheMs: Math.round((performance.now() - cacheStartedAt) * 10) / 10,
        totalMs: Math.round((performance.now() - totalStartedAt) * 10) / 10,
      });
      return null;
    }
    console.error('[hamper.realtime.telemetry]', {
      contextId, expectedRevision, result: 'error', errorCode: error.code ?? null,
      rpcMs: Math.round(rpcMs * 10) / 10,
      totalMs: Math.round((performance.now() - totalStartedAt) * 10) / 10,
    });
    throw error;
  }

  const entry = parseEntry(data);
  if (!entry || entry.contextId !== contextId || entry.revision < expectedRevision) {
    throw new Error('Context authoritative chưa đạt revision được báo qua Realtime.');
  }
  const { customerId: _customerId, ...safeContext } = entry.context;
  const cacheStartedAt = performance.now();
  await upsertDisplayPickedContextCache(userId, {
    contextId: entry.contextId,
    revision: entry.revision,
    updatedAt: entry.updatedAt,
    value: { ...entry, context: safeContext },
  });
  console.info('[hamper.realtime.telemetry]', {
    contextId, expectedRevision, receivedRevision: entry.revision, result: 'upserted',
    rpcMs: Math.round(rpcMs * 10) / 10,
    cacheMs: Math.round((performance.now() - cacheStartedAt) * 10) / 10,
    totalMs: Math.round((performance.now() - totalStartedAt) * 10) / 10,
  });
  return entry;
}

export async function fetchHamperPickedList(): Promise<HamperPickedListResult> {
  const userId = await getDisplayWorkingScopeId();
  if (!userId) throw new Error('Phiên nhân viên chưa sẵn sàng để đọc Danh sách Hamper đã pick.');

  let refreshError: string | null = null;
  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient.rpc('get_hamper_picked_list');
      if (error) throw error;
      const entries = parseList(data);
      const verifiedAt = await replaceDisplayPickedContextCache(userId, cacheRecords(entries));
      return { entries, source: 'server', verifiedAt, refreshError: null };
    } catch (error) {
      refreshError = error instanceof Error ? error.message : 'Không thể xác minh danh sách trên máy chủ.';
    }
  } else {
    refreshError = 'Kết nối dữ liệu chung chưa sẵn sàng.';
  }

  try {
    const cached = await readDisplayPickedContextCache<HamperPickedListEntry>(userId);
    if (!cached.verifiedAt) throw new Error('Thiết bị chưa có bản Picked Hamper đã xác minh trước đó.');
    const entries = cached.records.map((record) => {
      const parsed = parseEntry(record.value);
      if (!parsed || parsed.contextId !== record.contextId || parsed.revision !== record.revision
        || parsed.updatedAt !== record.updatedAt) {
        throw new Error('Picked Hamper cache không khớp với mốc xác minh.');
      }
      return parsed;
    }).sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
    return { entries, source: 'cache', verifiedAt: cached.verifiedAt, refreshError };
  } catch (cacheError) {
    throw new Error(refreshError + ' ' + (cacheError instanceof Error ? cacheError.message : 'Không thể đọc bản đã lưu trên thiết bị.'));
  }
}
