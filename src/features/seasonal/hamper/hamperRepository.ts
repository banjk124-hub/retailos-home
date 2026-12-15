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


export type HamperCollectionLineInput = {
  lineId: string;
  catalogRowId?: string | null;
  catalogIdentityMode?: 'goldcode' | 'goldcode-barcode' | 'legacy-barcode' | null;
  goldcode: string;
  barcode: string;
  productName: string;
  imageUrl: string | null;
  quantityPerSet: number;
  appliedPrice: number;
  regularPrice: number | null;
  promotionLabel: string | null;
  rawDisplayPrice: string;
  snapshotReleaseId: string;
  snapshotDate: string;
};

export type HamperCollectionCommitPayload = {
  collectionType: 'display' | 'customer';
  name: string;
  customer: null | {
    customerName: string;
    customerPhone: string;
    plannedSetCount: number;
    budgetPerSet: number;
  };
  giftSets: Array<{
    giftSetId: string;
    name: string;
    setQuantity: number;
    sortOrder?: number;
    lines: HamperCollectionLineInput[];
  }>;
};

export type HamperCollectionSnapshot = HamperSavedSnapshot & {
  collectionType: 'display' | 'customer';
  customer: HamperCollectionCommitPayload['customer'];
  schemaVersion: 1 | 2;
  giftSets: Array<{
    giftSetId: string;
    name: string;
    setQuantity: number;
    sortOrder: number;
    lines: HamperCollectionLineInput[];
  }>;
};

export type HamperCollectionSyncSnapshot = {
  asOf: string;
  collections: HamperCollectionSnapshot[];
};

function parseCollectionSnapshot(value: unknown): HamperCollectionSnapshot {
  if (!value || typeof value !== 'object') throw new Error('Collection authoritative response is not an object.');
  const row = value as Record<string, any>;
  if (typeof row.id !== 'string' || typeof row.name !== 'string' ||
      !Number.isSafeInteger(Number(row.revision)) ||
      (row.status !== 'active' && row.status !== 'archived') ||
      typeof row.created_at !== 'string' || typeof row.updated_at !== 'string' ||
      (row.collectionType !== 'display' && row.collectionType !== 'customer') ||
      (row.schemaVersion !== 1 && row.schemaVersion !== 2) || !Array.isArray(row.items) || !Array.isArray(row.giftSets)) {
    throw new Error('Collection authoritative response is incomplete.');
  }
  const items = row.items.map((item: any) => ({
    ...item,
    quantity: Number(item.quantity),
    applied_price: Number(item.applied_price),
    regular_price: item.regular_price === null ? null : Number(item.regular_price),
  }));
  const giftSets: HamperCollectionSnapshot['giftSets'] = row.giftSets.map((set: any) => ({
    giftSetId: String(set.giftSetId),
    name: String(set.name),
    setQuantity: Number(set.setQuantity),
    sortOrder: Number(set.sortOrder),
    lines: (Array.isArray(set.lines) ? set.lines : []).map((line: any) => ({
      lineId: String(line.lineId),
      catalogRowId: line.catalogRowId ?? null,
      catalogIdentityMode: line.catalogIdentityMode ?? null,
      goldcode: String(line.goldcode),
      barcode: String(line.barcode ?? ''),
      productName: String(line.productName),
      imageUrl: line.imageUrl ?? null,
      quantityPerSet: Number(line.quantityPerSet),
      appliedPrice: Number(line.appliedPrice),
      regularPrice: line.regularPrice === null ? null : Number(line.regularPrice),
      promotionLabel: line.promotionLabel ?? null,
      rawDisplayPrice: String(line.rawDisplayPrice),
      snapshotReleaseId: String(line.snapshotReleaseId),
      snapshotDate: String(line.snapshotDate),
    })),
  }));
  const customer = row.customer === null ? null : {
    customerName: String(row.customer?.customerName ?? ''),
    customerPhone: String(row.customer?.customerPhone ?? ''),
    plannedSetCount: Number(row.customer?.plannedSetCount),
    budgetPerSet: Number(row.customer?.budgetPerSet),
  };
  const snapshot: HamperCollectionSnapshot = {
    id: row.id,
    name: row.name,
    revision: Number(row.revision),
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    items,
    collectionType: row.collectionType,
    customer,
    schemaVersion: row.schemaVersion,
    giftSets,
  };
  if (snapshot.collectionType === 'display' && snapshot.customer !== null) {
    throw new Error('Display Collection unexpectedly contains customer data.');
  }
  if (snapshot.collectionType === 'customer' && !snapshot.customer &&
      !(snapshot.status === 'archived' && snapshot.items.length === 0 && snapshot.giftSets.length === 0)) {
    throw new Error('Customer Collection is missing customer data.');
  }
  if (giftSets.some((set) => !set.giftSetId || !set.name.trim() ||
      !Number.isSafeInteger(set.setQuantity) || set.setQuantity < 1 ||
      !Number.isSafeInteger(set.sortOrder) || set.sortOrder < 0 ||
      set.lines.some((line) => !line.lineId || !line.goldcode.trim() || !line.productName.trim() ||
        !Number.isSafeInteger(line.quantityPerSet) || line.quantityPerSet < 1 || line.quantityPerSet > 999 ||
        !Number.isSafeInteger(line.appliedPrice) || line.appliedPrice <= 0))) {
    throw new Error('Collection contains an invalid Gift Set or Product Line.');
  }
  return snapshot;
}

export async function getSavedHamperCollection(
  client: SupabaseClient,
  collectionId: string,
): Promise<HamperCollectionSnapshot | null> {
  const { data, error } = await client.rpc('get_tet_hamper_collection', { p_collection_id: collectionId });
  if (error) throw error;
  return data === null ? null : parseCollectionSnapshot(data);
}

export async function getSavedHamperCollectionSyncSnapshot(
  client: SupabaseClient,
): Promise<HamperCollectionSyncSnapshot> {
  const { data, error } = await client.rpc('get_tet_hamper_collection_sync_snapshot');
  if (error) throw error;
  if (!data || typeof data !== 'object') throw new Error('Collection sync snapshot is invalid.');
  const snapshot = data as { asOf?: unknown; collections?: unknown };
  if (typeof snapshot.asOf !== 'string' || !Number.isFinite(Date.parse(snapshot.asOf)) ||
      !Array.isArray(snapshot.collections)) {
    throw new Error('Collection sync snapshot is incomplete.');
  }
  const collections = snapshot.collections.map(parseCollectionSnapshot);
  if (collections.some((collection) => collection.status !== 'active')) {
    throw new Error('Active Collection snapshot contains an archived Collection.');
  }
  return { asOf: snapshot.asOf, collections };
}

export async function commitSavedHamperCollection(
  client: SupabaseClient,
  input: {
    p_collection_id: string | null;
    p_expected_revision: number;
    p_request_id: string;
    p_payload: HamperCollectionCommitPayload;
  },
): Promise<HamperCollectionSnapshot> {
  const { data, error } = await client.rpc('commit_tet_hamper_collection', input);
  if (error) throw error;
  return parseCollectionSnapshot(data);
}

export async function archiveSavedHamperCollection(
  client: SupabaseClient,
  input: { p_collection_id: string; p_expected_revision: number; p_request_id: string },
): Promise<HamperCollectionSnapshot> {
  const { data, error } = await client.rpc('archive_tet_hamper_collection', input);
  if (error) throw error;
  return parseCollectionSnapshot(data);
}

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
