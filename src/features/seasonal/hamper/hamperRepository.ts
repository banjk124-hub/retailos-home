import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  HamperSavedItemSnapshot,
  HamperSavedSnapshot,
  HamperSharedSummary,
} from './hamperLocalStore';

export type HamperSaveItemInput = Omit<HamperSavedItemSnapshot, 'id' | 'hamper_id'>;

export type HamperSaveInput = {
  p_hamper_id: string | null;
  p_expected_revision: number;
  p_request_id: string;
  p_name: string;
  p_items: HamperSaveItemInput[];
};

export type HamperSaveResult = {
  id: string;
  name: string;
  revision: number;
  status: 'active' | 'archived';
  updated_at: string;
};

type HamperListRow = {
  id: string;
  name: string;
  revision: number | string;
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
  item_count: number | string;
};

type HamperDetailRow = {
  id: string;
  name: string;
  revision: number | string;
  status: 'active' | 'archived';
  created_at: string;
  updated_at: string;
  items: Array<Omit<HamperSavedItemSnapshot, 'applied_price' | 'regular_price' | 'quantity'> & {
    applied_price: number | string;
    regular_price: number | string | null;
    quantity: number | string;
  }>;
};


export type HamperSyncSnapshot = {
  asOf: string;
  hampers: HamperSavedSnapshot[];
};

export async function getSavedHamperSyncSnapshot(client: SupabaseClient): Promise<HamperSyncSnapshot> {
  const { data, error } = await client.rpc('get_tet_hamper_sync_snapshot');
  if (error) throw error;
  if (!data || typeof data !== 'object') throw new Error('Ảnh chụp đồng bộ bộ quà trả về không hợp lệ.');

  const snapshot = data as { asOf?: unknown; hampers?: unknown };
  if (
    typeof snapshot.asOf !== 'string' ||
    !Number.isFinite(Date.parse(snapshot.asOf)) ||
    !Array.isArray(snapshot.hampers)
  ) {
    throw new Error('Ảnh chụp đồng bộ bộ quà chưa đầy đủ.');
  }

  const hampers = (snapshot.hampers as HamperDetailRow[]).map((row) => {
    if (!row || typeof row.id !== 'string' || !Array.isArray(row.items)) {
      throw new Error('Một bộ quà trong ảnh chụp đồng bộ không hợp lệ.');
    }
    return {
      ...row,
      revision: Number(row.revision),
      items: row.items.map((item) => ({
        ...item,
        quantity: Number(item.quantity),
        applied_price: Number(item.applied_price),
        regular_price: item.regular_price === null ? null : Number(item.regular_price),
      })),
    };
  });

  return { asOf: snapshot.asOf, hampers };
}

export async function listSavedHampers(client: SupabaseClient): Promise<HamperSharedSummary[]> {
  const { data, error } = await client.rpc('list_tet_hampers');
  if (error) throw error;
  if (!Array.isArray(data)) throw new Error('Danh sách bộ quà trả về không hợp lệ.');

  return (data as HamperListRow[]).map((row) => ({
    id: row.id,
    name: row.name,
    revision: Number(row.revision),
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    itemCount: Number(row.item_count ?? 0),
  }));
}

export async function getSavedHamperDetail(
  client: SupabaseClient,
  hamperId: string,
): Promise<HamperSavedSnapshot | null> {
  const { data, error } = await client.rpc('get_tet_hamper_detail', {
    p_hamper_id: hamperId,
  });
  if (error) throw error;
  if (!data || typeof data !== 'object') return null;

  const row = data as HamperDetailRow;
  if (row.id !== hamperId || !Array.isArray(row.items)) return null;

  return {
    ...row,
    revision: Number(row.revision),
    items: row.items.map((item) => ({
      ...item,
      quantity: Number(item.quantity),
      applied_price: Number(item.applied_price),
      regular_price: item.regular_price === null ? null : Number(item.regular_price),
    })),
  };
}

export async function saveSavedHamper(
  client: SupabaseClient,
  input: HamperSaveInput,
): Promise<HamperSaveResult> {
  const { data, error } = await client.rpc('save_tet_hamper', input);
  if (error) throw error;
  if (!data || typeof data !== 'object') throw new Error('Phản hồi lưu bộ quà không hợp lệ.');

  const result = data as Partial<HamperSaveResult>;
  if (
    typeof result.id !== 'string' ||
    typeof result.name !== 'string' ||
    !Number.isSafeInteger(Number(result.revision)) ||
    (result.status !== 'active' && result.status !== 'archived') ||
    typeof result.updated_at !== 'string'
  ) {
    throw new Error('Phản hồi lưu bộ quà chưa đầy đủ.');
  }

  return {
    id: result.id,
    name: result.name,
    revision: Number(result.revision),
    status: result.status,
    updated_at: result.updated_at,
  };
}
