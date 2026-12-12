import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  HamperSavedItemSnapshot,
  HamperSavedSnapshot,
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

export async function archiveSavedHamper(
  client: SupabaseClient,
  input: { p_hamper_id: string; p_expected_revision: number; p_request_id: string },
): Promise<HamperSaveResult> {
  const { data, error } = await client.rpc('archive_tet_hamper', input);
  if (error) throw error;
  if (!data || typeof data !== 'object') throw new Error('Phản hồi xóa bộ quà không hợp lệ.');

  const result = data as Partial<HamperSaveResult>;
  if (
    typeof result.id !== 'string' ||
    typeof result.name !== 'string' ||
    !Number.isSafeInteger(Number(result.revision)) ||
    result.status !== 'archived' ||
    typeof result.updated_at !== 'string'
  ) {
    throw new Error('Phản hồi xóa bộ quà chưa đầy đủ.');
  }

  return {
    id: result.id,
    name: result.name,
    revision: Number(result.revision),
    status: 'archived',
    updated_at: result.updated_at,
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
