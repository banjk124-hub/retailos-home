import { ensureHamperLocalDatabaseReady, type HamperSavedItemSnapshot, type HamperWorkingState } from './hamperLocalStore';
import type { HamperCatalogIdentityMode, HamperPriceBaseline } from './hamperPricing';

const DATABASE_NAME = 'retailos-hamper-feature';
const DATABASE_VERSION = 5;
const DRAFTS_STORE = 'working-drafts';
const ACTIVE_STORE = 'active-working-drafts';
const QUARANTINE_STORE = 'working-draft-quarantine';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type HamperDraftLine = {
  lineId: string;
  goldcode: string;
  barcode: string;
  catalogRowId?: string;
  catalogIdentityMode?: HamperCatalogIdentityMode | 'legacy-barcode';
  quantityPerSet: number;
  savedItem?: HamperSavedItemSnapshot;
  priceBaseline?: HamperPriceBaseline;
};

export type HamperDraftGiftSet = {
  giftSetId: string;
  name: string;
  setQuantity: number;
  lines: HamperDraftLine[];
};

export type HamperDraftCustomer = {
  customerName: string;
  customerPhone: string;
  plannedSetCount: number;
  budgetPerSet: number;
};

export type HamperDraftCollection = {
  collectionType: 'display' | 'customer';
  name: string;
  customer: HamperDraftCustomer | null;
  giftSets: HamperDraftGiftSet[];
};

export type HamperCommitReceipt = {
  requestId: string;
  collectionId: string;
  committedRevision: number;
  payloadFingerprint: string;
  receivedAt: string;
  status: 'active' | 'archived';
};

export type HamperDraftCommitIntent = {
  requestId: string;
  collectionId: string | null;
  expectedRemoteRevision: number;
  payloadFingerprint: string;
  createdAt: string;
  outcomeUnknown: boolean;
  /** Immutable normalized RPC payload. Optional only for pre-RA-03C compatibility records. */
  frozenPayload?: unknown;
  /** Persisted immediately after the RPC response, before authoritative read/cache work. */
  receipt?: HamperCommitReceipt;
};

export type HamperDraftRecord = {
  draftId: string;
  ownerId: string;
  schemaVersion: 1;
  localRevision: number;
  baseCollectionId: string | null;
  baseRemoteRevision: number | null;
  collection: HamperDraftCollection;
  commitIntent: HamperDraftCommitIntent | null;
  lastCommitReceipt?: HamperCommitReceipt | null;
  createdAt: string;
  updatedAt: string;
  lastOpenedAt: string;
  lastSelectedGiftSetId?: string | null;
  legacyState?: HamperWorkingState;
};

type ActiveDraftRecord = { ownerId: string; draftId: string; updatedAt: string };

export type HamperQuarantinedDraftSummary = {
  quarantineId: string;
  originalDraftId: string;
  capturedAt: string;
  reason: string;
};

type HamperQuarantinedDraftRecord = HamperQuarantinedDraftSummary & {
  ownerId: string;
  rawRecord: unknown;
};

function openDatabase(ownerId: string): Promise<IDBDatabase> {
  // The v3→v4 upgrade and legacy-record conversion are owned by hamperLocalStore.
  return ensureHamperLocalDatabaseReady().then(() => new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Không thể mở bộ nhớ bản nháp Hamper.'));
    request.onblocked = () => reject(new Error('Bộ nhớ bản nháp Hamper đang được nâng cấp ở tab khác.'));
  }));
}

function validCollection(collection: HamperDraftCollection): boolean {
  if (!collection || (collection.collectionType !== 'display' && collection.collectionType !== 'customer') ||
      typeof collection.name !== 'string' || !collection.name.trim() || collection.name.length > 80 || !Array.isArray(collection.giftSets)) return false;
  if (collection.collectionType === 'display' && collection.customer !== null) return false;
  if (collection.collectionType === 'customer') {
    const customer = collection.customer;
    if (!customer || typeof customer.customerName !== 'string' || !customer.customerName.trim() ||
        typeof customer.customerPhone !== 'string' || !customer.customerPhone.trim() ||
        !Number.isSafeInteger(customer.plannedSetCount) || customer.plannedSetCount < 1 ||
        !Number.isSafeInteger(customer.budgetPerSet) || customer.budgetPerSet < 0) return false;
  }
  return collection.giftSets.every((set) =>
    Boolean(set && typeof set.giftSetId === 'string' && UUID_PATTERN.test(set.giftSetId) &&
      typeof set.name === 'string' && set.name.trim() &&
      Number.isSafeInteger(set.setQuantity) && set.setQuantity > 0 && Array.isArray(set.lines) &&
      set.lines.every((line) => Boolean(line && typeof line.lineId === 'string' && UUID_PATTERN.test(line.lineId) &&
        typeof line.goldcode === 'string' && line.goldcode.trim() &&
        typeof line.barcode === 'string' && Number.isSafeInteger(line.quantityPerSet) && line.quantityPerSet > 0 && line.quantityPerSet <= 999)))
  );
}

function validDraft(value: unknown, ownerId: string): value is HamperDraftRecord {
  if (!value || typeof value !== 'object') return false;
  const draft = value as HamperDraftRecord;
  return typeof draft.draftId === 'string' && Boolean(draft.draftId) &&
    draft.ownerId === ownerId && draft.schemaVersion === 1 &&
    Number.isSafeInteger(draft.localRevision) && draft.localRevision >= 0 &&
    (draft.baseCollectionId === null || typeof draft.baseCollectionId === 'string') &&
    (draft.baseCollectionId === null ? draft.baseRemoteRevision === null : (Number.isSafeInteger(draft.baseRemoteRevision) && (draft.baseRemoteRevision ?? 0) >= 1)) &&
    validCollection(draft.collection) &&
    (draft.commitIntent === null || Boolean(draft.commitIntent &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(draft.commitIntent.requestId) &&
      (draft.commitIntent.collectionId === null ? draft.commitIntent.expectedRemoteRevision === 0 : UUID_PATTERN.test(draft.commitIntent.collectionId)) &&
      Number.isSafeInteger(draft.commitIntent.expectedRemoteRevision) &&
      draft.commitIntent.expectedRemoteRevision >= 0 &&
      typeof draft.commitIntent.payloadFingerprint === 'string' && Boolean(draft.commitIntent.payloadFingerprint) &&
      // Legacy v5 intents may contain older non-SHA labels. Tighten to SHA-256 only
      // once the immutable RA-03C payload or a server receipt is present.
      (draft.commitIntent.frozenPayload === undefined || (
        Boolean(draft.commitIntent.frozenPayload && typeof draft.commitIntent.frozenPayload === 'object') &&
        /^[0-9a-f]{64}$/i.test(draft.commitIntent.payloadFingerprint)
      )) &&
      typeof draft.commitIntent.createdAt === 'string' && typeof draft.commitIntent.outcomeUnknown === 'boolean' &&
      (draft.commitIntent.receipt === undefined || Boolean(
        draft.commitIntent.receipt &&
        draft.commitIntent.receipt.requestId === draft.commitIntent.requestId &&
        typeof draft.commitIntent.receipt.collectionId === 'string' &&
        Number.isSafeInteger(draft.commitIntent.receipt.committedRevision) &&
        draft.commitIntent.receipt.committedRevision === draft.commitIntent.expectedRemoteRevision + 1 &&
        draft.commitIntent.receipt.payloadFingerprint === draft.commitIntent.payloadFingerprint &&
        typeof draft.commitIntent.receipt.receivedAt === 'string' &&
        ['active', 'archived'].includes(draft.commitIntent.receipt.status)
      )))) &&
    (draft.lastCommitReceipt === undefined || draft.lastCommitReceipt === null || Boolean(
      typeof draft.lastCommitReceipt.requestId === 'string' &&
      typeof draft.lastCommitReceipt.collectionId === 'string' &&
      Number.isSafeInteger(draft.lastCommitReceipt.committedRevision) &&
      /^[0-9a-f]{64}$/i.test(draft.lastCommitReceipt.payloadFingerprint) &&
      typeof draft.lastCommitReceipt.receivedAt === 'string' &&
      ['active', 'archived'].includes(draft.lastCommitReceipt.status)
    )) &&
    typeof draft.createdAt === 'string' && typeof draft.updatedAt === 'string' &&
    typeof draft.lastOpenedAt === 'string';
}

function transact<T>(
  ownerId: string,
  mode: IDBTransactionMode,
  operation: (drafts: IDBObjectStore, active: IDBObjectStore, resolve: (value: T) => void, reject: (error: unknown) => void) => void,
): Promise<T> {
  return openDatabase(ownerId).then((database) => new Promise<T>((resolve, reject) => {
    const transaction = database.transaction([DRAFTS_STORE, ACTIVE_STORE], mode);
    let value!: T;
    let ready = false;
    let settled = false;
    const fail = (error: unknown) => {
      if (settled) return;
      settled = true;
      reject(error);
    };
    transaction.oncomplete = () => {
      if (settled) return;
      if (!ready) { fail(new Error('Giao dịch bản nháp kết thúc nhưng chưa xác minh kết quả.')); return; }
      settled = true;
      resolve(value);
    };
    transaction.onerror = () => fail(transaction.error ?? new Error('Giao dịch bản nháp Hamper thất bại.'));
    transaction.onabort = () => fail(transaction.error ?? new Error('Giao dịch bản nháp Hamper bị hủy.'));
    const abort = (error: unknown) => { try { transaction.abort(); } catch {} fail(error); };
    try {
      operation(transaction.objectStore(DRAFTS_STORE), transaction.objectStore(ACTIVE_STORE), (result) => {
        value = result;
        ready = true;
      }, abort);
    } catch (error) {
      try { transaction.abort(); } catch {}
      fail(error);
    }
  }).finally(() => database.close()));
}

export type HamperDraftMigrationStatus = {
  ownerId: string;
  status: 'migrated' | 'needs-recovery';
  migratedDraftId?: string;
  legacyRecordRetained: true;
  updatedAt: string;
};

export async function getHamperDraftMigrationStatus(ownerId: string): Promise<HamperDraftMigrationStatus | undefined> {
  if (!ownerId.trim()) return undefined;
  const database = await openDatabase(ownerId);
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction('working-draft-migrations', 'readonly');
      const request = transaction.objectStore('working-draft-migrations').get(ownerId);
      request.onerror = () => reject(request.error ?? new Error('Không thể đọc trạng thái chuyển đổi bản nháp.'));
      request.onsuccess = () => {
        const value = request.result as HamperDraftMigrationStatus | undefined;
        if (value === undefined) { resolve(undefined); return; }
        if (value.ownerId !== ownerId || !['migrated', 'needs-recovery'].includes(value.status) ||
            value.legacyRecordRetained !== true || typeof value.updatedAt !== 'string') {
          reject(new Error('Trạng thái chuyển đổi bản nháp không hợp lệ.'));
          return;
        }
        resolve(value);
      };
      transaction.onerror = () => reject(transaction.error ?? new Error('Không thể đọc trạng thái chuyển đổi bản nháp.'));
    });
  } finally {
    database.close();
  }
}


export async function listHamperDraftLibrary(ownerId: string): Promise<{
  drafts: HamperDraftRecord[];
  quarantined: HamperQuarantinedDraftSummary[];
}> {
  if (!ownerId.trim()) return { drafts: [], quarantined: [] };
  const database = await openDatabase(ownerId);
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction([DRAFTS_STORE, ACTIVE_STORE, QUARANTINE_STORE], 'readwrite');
      const draftsStore = transaction.objectStore(DRAFTS_STORE);
      const activeStore = transaction.objectStore(ACTIVE_STORE);
      const quarantineStore = transaction.objectStore(QUARANTINE_STORE);
      const valid: HamperDraftRecord[] = [];
      const newlyQuarantined: HamperQuarantinedDraftSummary[] = [];
      let existingQuarantine: HamperQuarantinedDraftRecord[] = [];
      let settled = false;
      const fail = (error: unknown) => {
        if (settled) return;
        settled = true;
        try { transaction.abort(); } catch {}
        reject(error);
      };
      transaction.oncomplete = () => {
        if (settled) return;
        settled = true;
        const quarantined = [...existingQuarantine, ...newlyQuarantined]
          .map(({ quarantineId, originalDraftId, capturedAt, reason }) => ({ quarantineId, originalDraftId, capturedAt, reason }))
          .sort((a, b) => b.capturedAt.localeCompare(a.capturedAt));
        resolve({
          drafts: valid.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
          quarantined,
        });
      };
      transaction.onerror = () => fail(transaction.error ?? new Error('Không thể đọc thư viện bản nháp Hamper.'));
      transaction.onabort = () => fail(transaction.error ?? new Error('Giao dịch cách ly bản nháp Hamper bị hủy.'));

      let activeDraftId: string | null = null;
      const activeRead = activeStore.get(ownerId);
      activeRead.onerror = () => fail(activeRead.error ?? new Error('Không thể đọc bản nháp đang mở.'));
      activeRead.onsuccess = () => {
        const pointer = activeRead.result as ActiveDraftRecord | undefined;
        activeDraftId = pointer?.ownerId === ownerId && typeof pointer.draftId === 'string' ? pointer.draftId : null;
      };

      const quarantineRead = quarantineStore.index('ownerId').getAll(ownerId);
      quarantineRead.onerror = () => fail(quarantineRead.error ?? new Error('Không thể đọc danh sách bản nháp cần khôi phục.'));
      quarantineRead.onsuccess = () => {
        existingQuarantine = quarantineRead.result as HamperQuarantinedDraftRecord[];
      };

      const cursorRequest = draftsStore.index('ownerId').openCursor(IDBKeyRange.only(ownerId));
      cursorRequest.onerror = () => fail(cursorRequest.error ?? new Error('Không thể duyệt các bản nháp của nhân viên.'));
      cursorRequest.onsuccess = () => {
        const cursor = cursorRequest.result;
        if (!cursor) {
          return;
        }
        const record = cursor.value as unknown;
        if (validDraft(record, ownerId)) {
          valid.push(record);
          cursor.continue();
          return;
        }
        const raw = record && typeof record === 'object' ? record as Record<string, unknown> : { value: record };
        const quarantine: HamperQuarantinedDraftRecord = {
          quarantineId: crypto.randomUUID(),
          ownerId,
          originalDraftId: typeof raw.draftId === 'string' ? raw.draftId : String(cursor.primaryKey),
          capturedAt: new Date().toISOString(),
          reason: 'schema-or-domain-validation-failed',
          rawRecord: record,
        };
        const preserve = quarantineStore.add(quarantine);
        preserve.onerror = () => fail(preserve.error ?? new Error('Không thể bảo toàn dữ liệu bản nháp lỗi.'));
        preserve.onsuccess = () => {
          newlyQuarantined.push({
            quarantineId: quarantine.quarantineId,
            originalDraftId: quarantine.originalDraftId,
            capturedAt: quarantine.capturedAt,
            reason: quarantine.reason,
          });
          const remove = cursor.delete();
          remove.onerror = () => fail(remove.error ?? new Error('Đã lưu bản sao khôi phục nhưng chưa thể cách ly bản ghi lỗi.'));
          remove.onsuccess = () => {
            if (activeDraftId === String(cursor.primaryKey)) {
              const clearPointer = activeStore.delete(ownerId);
              clearPointer.onerror = () => fail(clearPointer.error ?? new Error('Không thể làm sạch con trỏ bản nháp đã cách ly.'));
              clearPointer.onsuccess = () => cursor.continue();
            } else cursor.continue();
          };
        };
      };
    });
  } finally {
    database.close();
  }
}

export async function listHamperQuarantinedDrafts(ownerId: string): Promise<HamperQuarantinedDraftSummary[]> {
  return (await listHamperDraftLibrary(ownerId)).quarantined;
}

export async function getHamperQuarantinedDraft(ownerId: string, quarantineId: string): Promise<HamperQuarantinedDraftRecord | undefined> {
  if (!ownerId.trim() || !quarantineId.trim()) return undefined;
  const database = await openDatabase(ownerId);
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(QUARANTINE_STORE, 'readonly');
      const request = transaction.objectStore(QUARANTINE_STORE).get(quarantineId);
      request.onerror = () => reject(request.error ?? new Error('Không thể đọc dữ liệu khôi phục bản nháp.'));
      request.onsuccess = () => {
        const record = request.result as HamperQuarantinedDraftRecord | undefined;
        resolve(record?.ownerId === ownerId ? record : undefined);
      };
      transaction.onerror = () => reject(transaction.error ?? new Error('Không thể đọc dữ liệu khôi phục bản nháp.'));
    });
  } finally {
    database.close();
  }
}

/** Restore only after the current application can validate the preserved raw record unchanged. */
export async function restoreHamperQuarantinedDraft(ownerId: string, quarantineId: string): Promise<HamperDraftRecord> {
  if (!ownerId.trim() || !quarantineId.trim()) throw new Error('Thông tin khôi phục bản nháp không hợp lệ.');
  const database = await openDatabase(ownerId);
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction([DRAFTS_STORE, ACTIVE_STORE, QUARANTINE_STORE], 'readwrite');
      const drafts = transaction.objectStore(DRAFTS_STORE);
      const active = transaction.objectStore(ACTIVE_STORE);
      const quarantineStore = transaction.objectStore(QUARANTINE_STORE);
      let restored: HamperDraftRecord | undefined;
      let settled = false;
      const fail = (error: unknown) => {
        if (settled) return;
        settled = true;
        try { transaction.abort(); } catch {}
        reject(error);
      };
      transaction.oncomplete = () => {
        if (settled) return;
        settled = true;
        if (!restored) { reject(new Error('Không thể xác nhận bản nháp đã khôi phục.')); return; }
        resolve(restored);
      };
      transaction.onerror = () => fail(transaction.error ?? new Error('Không thể khôi phục bản nháp Hamper.'));
      transaction.onabort = () => fail(transaction.error ?? new Error('Giao dịch khôi phục bản nháp Hamper bị hủy.'));
      const read = quarantineStore.get(quarantineId);
      read.onerror = () => fail(read.error ?? new Error('Không thể đọc bản ghi cần khôi phục.'));
      read.onsuccess = () => {
        const quarantined = read.result as HamperQuarantinedDraftRecord | undefined;
        if (!quarantined || quarantined.ownerId !== ownerId) { fail(new Error('Bản ghi khôi phục không tồn tại hoặc không thuộc nhân viên hiện tại.')); return; }
        const candidate = quarantined.rawRecord;
        if (!validDraft(candidate, ownerId) || candidate.draftId !== quarantined.originalDraftId) {
          fail(new Error('Bản ghi gốc vẫn chưa tương thích với phiên bản ứng dụng này. Hãy xuất dữ liệu gốc để tiếp tục xử lý; dữ liệu được giữ nguyên.'));
          return;
        }
        const existing = drafts.get(candidate.draftId);
        existing.onerror = () => fail(existing.error ?? new Error('Không thể kiểm tra ID bản nháp cần khôi phục.'));
        existing.onsuccess = () => {
          if (existing.result !== undefined) { fail(new Error('Đã tồn tại bản nháp cùng ID; không ghi đè dữ liệu hiện có.')); return; }
          const write = drafts.add(candidate);
          write.onerror = () => fail(write.error ?? new Error('Không thể phục hồi bản nháp vào thư viện.'));
          write.onsuccess = () => {
            const verify = drafts.get(candidate.draftId);
            verify.onerror = () => fail(verify.error ?? new Error('Không thể xác minh bản nháp đã khôi phục.'));
            verify.onsuccess = () => {
              if (!validDraft(verify.result, ownerId)) { fail(new Error('Xác minh bản nháp khôi phục thất bại.')); return; }
              restored = verify.result;
              const pointer = active.put({ ownerId, draftId: candidate.draftId, updatedAt: new Date().toISOString() } satisfies ActiveDraftRecord);
              pointer.onerror = () => fail(pointer.error ?? new Error('Không thể đặt bản nháp vừa khôi phục làm bản đang mở.'));
              pointer.onsuccess = () => {
                const remove = quarantineStore.delete(quarantineId);
                remove.onerror = () => fail(remove.error ?? new Error('Không thể hoàn tất chuyển bản ghi khỏi khu cách ly.'));
              };
            };
          };
        };
      };
    });
  } finally {
    database.close();
  }
}

export async function listHamperWorkingDrafts(ownerId: string): Promise<HamperDraftRecord[]> {
  return (await listHamperDraftLibrary(ownerId)).drafts;
}

export async function getHamperWorkingDraft(ownerId: string, draftId: string): Promise<HamperDraftRecord | undefined> {
  if (!ownerId.trim() || !draftId.trim()) return undefined;
  return transact(ownerId, 'readonly', (drafts, _active, resolve, reject) => {
    const request = drafts.get(draftId);
    request.onerror = () => reject(request.error ?? new Error('Không thể đọc bản nháp Hamper.'));
    request.onsuccess = () => {
      if (request.result === undefined) { resolve(undefined); return; }
      if (!validDraft(request.result, ownerId)) { reject(new Error('Bản nháp không tồn tại hoặc không thuộc nhân viên hiện tại.')); return; }
      resolve(request.result);
    };
  });
}

export async function getActiveHamperWorkingDraft(ownerId: string): Promise<HamperDraftRecord | undefined> {
  if (!ownerId.trim()) return undefined;
  return transact(ownerId, 'readonly', (drafts, active, resolve, reject) => {
    const pointerRequest = active.get(ownerId);
    pointerRequest.onerror = () => reject(pointerRequest.error ?? new Error('Không thể đọc bản nháp đang mở.'));
    pointerRequest.onsuccess = () => {
      const pointer = pointerRequest.result as ActiveDraftRecord | undefined;
      if (!pointer) { resolve(undefined); return; }
      if (pointer.ownerId !== ownerId || typeof pointer.draftId !== 'string' || !pointer.draftId) {
        reject(new Error('Con trỏ bản nháp đang mở không hợp lệ.'));
        return;
      }
      const draftRequest = drafts.get(pointer.draftId);
      draftRequest.onerror = () => reject(draftRequest.error ?? new Error('Không thể khôi phục bản nháp đang mở.'));
      draftRequest.onsuccess = () => {
        if (!validDraft(draftRequest.result, ownerId)) { resolve(undefined); return; }
        resolve(draftRequest.result);
      };
    };
  });
}

export async function createHamperWorkingDraft(input: {
  ownerId: string;
  collection: HamperDraftCollection;
  draftId?: string;
}): Promise<HamperDraftRecord> {
  if (!input.ownerId.trim() || !validCollection(input.collection)) throw new Error('Thông tin bản nháp Hamper mới không hợp lệ.');
  const now = new Date().toISOString();
  const record: HamperDraftRecord = {
    draftId: input.draftId ?? crypto.randomUUID(),
    ownerId: input.ownerId,
    schemaVersion: 1,
    localRevision: 0,
    baseCollectionId: null,
    baseRemoteRevision: null,
    collection: input.collection,
    commitIntent: null,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
    lastSelectedGiftSetId: input.collection.giftSets[0]?.giftSetId ?? null,
  };
  await transact<void>(input.ownerId, 'readwrite', (drafts, active, resolve, reject) => {
    const existing = drafts.get(record.draftId);
    existing.onerror = () => reject(existing.error ?? new Error('Không thể kiểm tra ID bản nháp.'));
    existing.onsuccess = () => {
      if (existing.result !== undefined) { reject(new Error('ID bản nháp đã tồn tại; không ghi đè dữ liệu cũ.')); return; }
      const write = drafts.add(record);
      write.onerror = () => reject(write.error ?? new Error('Không thể tạo bản nháp Hamper.'));
      write.onsuccess = () => {
        const pointer = active.put({ ownerId: input.ownerId, draftId: record.draftId, updatedAt: now } satisfies ActiveDraftRecord);
        pointer.onerror = () => reject(pointer.error ?? new Error('Không thể đặt bản nháp vừa tạo làm bản đang mở.'));
        pointer.onsuccess = () => {
          const readBack = drafts.get(record.draftId);
          readBack.onerror = () => reject(readBack.error ?? new Error('Không thể xác minh bản nháp vừa tạo.'));
          readBack.onsuccess = () => {
            if (!validDraft(readBack.result, input.ownerId)) { reject(new Error('Xác minh bản nháp vừa tạo thất bại.')); return; }
            resolve();
          };
        };
      };
    };
  });
  return record;
}

export async function saveHamperWorkingDraft(input: {
  ownerId: string;
  draftId: string;
  expectedLocalRevision: number;
  collection: HamperDraftCollection;
  lastSelectedGiftSetId?: string | null;
  commitIntent?: HamperDraftCommitIntent | null;
}): Promise<HamperDraftRecord> {
  if (!validCollection(input.collection)) throw new Error('Nội dung bản nháp Hamper không hợp lệ.');
  let saved: HamperDraftRecord | undefined;
  await transact<void>(input.ownerId, 'readwrite', (drafts, active, resolve, reject) => {
    const request = drafts.get(input.draftId);
    request.onerror = () => reject(request.error ?? new Error('Không thể đọc bản nháp trước khi lưu.'));
    request.onsuccess = () => {
      const current = request.result;
      if (!validDraft(current, input.ownerId)) { reject(new Error('Bản nháp không tồn tại hoặc không thuộc nhân viên hiện tại.')); return; }
      if (current.localRevision !== input.expectedLocalRevision) { reject(new Error('HAMper_LOCAL_REVISION_CONFLICT')); return; }
      if (current.commitIntent) {
        reject(new Error('HAMper_COMMIT_INTENT_UNRESOLVED'));
        return;
      }
      if (input.lastSelectedGiftSetId !== undefined && input.lastSelectedGiftSetId !== null &&
          (!input.lastSelectedGiftSetId || !input.collection.giftSets.some((set) => set.giftSetId === input.lastSelectedGiftSetId))) {
        reject(new Error('Bộ quà được chọn không còn thuộc bản nháp này.'));
        return;
      }
      const now = new Date().toISOString();
      const next: HamperDraftRecord = {
        ...current,
        collection: input.collection,
        lastSelectedGiftSetId: input.lastSelectedGiftSetId !== undefined
          ? input.lastSelectedGiftSetId
          : current.lastSelectedGiftSetId && input.collection.giftSets.some((set) => set.giftSetId === current.lastSelectedGiftSetId)
            ? current.lastSelectedGiftSetId
            : input.collection.giftSets[0]?.giftSetId ?? null,
        commitIntent: input.commitIntent === undefined ? current.commitIntent : input.commitIntent,
        localRevision: current.localRevision + 1,
        updatedAt: now,
      };
      if (!validDraft(next, input.ownerId)) { reject(new Error('Bản nháp sau chỉnh sửa không hợp lệ.')); return; }
      const write = drafts.put(next);
      write.onerror = () => reject(write.error ?? new Error('Không thể lưu bản nháp Hamper.'));
      write.onsuccess = () => {
        const readBack = drafts.get(input.draftId);
        readBack.onerror = () => reject(readBack.error ?? new Error('Không thể xác minh bản nháp Hamper.'));
        readBack.onsuccess = () => {
          if (!validDraft(readBack.result, input.ownerId) || readBack.result.localRevision !== next.localRevision) {
            reject(new Error('Xác minh bản nháp sau khi lưu thất bại.'));
            return;
          }
          saved = readBack.result;
          const pointerRequest = active.get(input.ownerId);
          pointerRequest.onerror = () => reject(pointerRequest.error ?? new Error('Không thể đọc con trỏ bản nháp.'));
          pointerRequest.onsuccess = () => {
            if (pointerRequest.result?.draftId === input.draftId) {
              const pointer = active.put({ ownerId: input.ownerId, draftId: input.draftId, updatedAt: now } satisfies ActiveDraftRecord);
              pointer.onerror = () => reject(pointer.error ?? new Error('Không thể cập nhật con trỏ bản nháp.'));
              pointer.onsuccess = () => resolve();
            } else resolve();
          };
        };
      };
    };
  });
  if (!saved) throw new Error('Không thể xác nhận bản nháp đã lưu.');
  return saved;
}


/** Rename is a local revision-guarded command; it never mutates the committed Collection. */
export async function renameHamperWorkingDraft(input: {
  ownerId: string;
  draftId: string;
  expectedLocalRevision: number;
  name: string;
}): Promise<HamperDraftRecord> {
  const name = input.name.trim();
  if (!name || name.length > 80) throw new Error('Tên bản nháp phải có từ 1 đến 80 ký tự.');
  const current = await getHamperWorkingDraft(input.ownerId, input.draftId);
  if (!current) throw new Error('Không tìm thấy bản nháp cần đổi tên.');
  return saveHamperWorkingDraft({
    ownerId: input.ownerId,
    draftId: input.draftId,
    expectedLocalRevision: input.expectedLocalRevision,
    collection: { ...current.collection, name },
  });
}

/**
 * Add the immutable payload and/or a server receipt to an existing intent without
 * reopening the Working State for edits. This metadata-only transaction is safe to
 * replay and does not alter the business Collection payload.
 */
export async function updateHamperWorkingDraftCommitIntent(input: {
  ownerId: string;
  draftId: string;
  requestId: string;
  payloadFingerprint: string;
  frozenPayload?: unknown;
  receipt?: HamperCommitReceipt;
}): Promise<HamperDraftRecord> {
  if (!/^[0-9a-f]{64}$/i.test(input.payloadFingerprint)) {
    throw new Error('Commit payload fingerprint is invalid.');
  }
  let updated: HamperDraftRecord | undefined;
  await transact<void>(input.ownerId, 'readwrite', (drafts, active, resolve, reject) => {
    const request = drafts.get(input.draftId);
    request.onerror = () => reject(request.error ?? new Error('Cannot read Working State commit intent.'));
    request.onsuccess = () => {
      const current = request.result;
      const intent = current?.commitIntent as HamperDraftCommitIntent | null | undefined;
      if (!validDraft(current, input.ownerId) || !intent || intent.requestId !== input.requestId ||
          intent.payloadFingerprint !== input.payloadFingerprint) {
        reject(new Error('Commit Intent no longer matches the immutable request.'));
        return;
      }
      if (input.frozenPayload !== undefined && intent.frozenPayload !== undefined &&
          JSON.stringify(intent.frozenPayload) !== JSON.stringify(input.frozenPayload)) {
        reject(new Error('Frozen commit payload is immutable and cannot be replaced.'));
        return;
      }
      if (input.receipt && (
        input.receipt.requestId !== intent.requestId ||
        input.receipt.payloadFingerprint !== intent.payloadFingerprint ||
        input.receipt.committedRevision !== intent.expectedRemoteRevision + 1 ||
        (intent.collectionId !== null && input.receipt.collectionId !== intent.collectionId)
      )) {
        reject(new Error('Server Commit Receipt does not match the persisted intent.'));
        return;
      }
      if (input.receipt && intent.receipt &&
          (intent.receipt.collectionId !== input.receipt.collectionId ||
           intent.receipt.committedRevision !== input.receipt.committedRevision ||
           intent.receipt.payloadFingerprint !== input.receipt.payloadFingerprint)) {
        reject(new Error('A different server receipt is already persisted for this request.'));
        return;
      }
      const nextIntent: HamperDraftCommitIntent = {
        ...intent,
        ...(input.frozenPayload !== undefined ? { frozenPayload: input.frozenPayload } : {}),
        ...(input.receipt ? { receipt: input.receipt, outcomeUnknown: false } : {}),
      };
      const now = new Date().toISOString();
      const next = { ...current, commitIntent: nextIntent, localRevision: current.localRevision + 1, updatedAt: now };
      const write = drafts.put(next);
      write.onerror = () => reject(write.error ?? new Error('Could not persist commit recovery metadata.'));
      write.onsuccess = () => {
        const verify = drafts.get(input.draftId);
        verify.onerror = () => reject(verify.error ?? new Error('Could not verify commit recovery metadata.'));
        verify.onsuccess = () => {
          if (!validDraft(verify.result, input.ownerId) ||
              verify.result.commitIntent?.requestId !== input.requestId ||
              (input.receipt && verify.result.commitIntent.receipt?.committedRevision !== input.receipt.committedRevision) ||
              (input.frozenPayload !== undefined && JSON.stringify(verify.result.commitIntent?.frozenPayload) !== JSON.stringify(input.frozenPayload))) {
            reject(new Error('Commit recovery metadata read-back failed.'));
            return;
          }
          updated = verify.result;
          const pointerRequest = active.get(input.ownerId);
          pointerRequest.onerror = () => reject(pointerRequest.error ?? new Error('Could not read active Working Session pointer.'));
          pointerRequest.onsuccess = () => {
            if (pointerRequest.result?.draftId === input.draftId) {
              const pointer = active.put({ ownerId: input.ownerId, draftId: input.draftId, updatedAt: now } satisfies ActiveDraftRecord);
              pointer.onerror = () => reject(pointer.error ?? new Error('Could not update active Working Session pointer.'));
              pointer.onsuccess = () => resolve();
            } else resolve();
          };
        };
      };
    };
  });
  if (!updated) throw new Error('Could not persist commit recovery metadata.');
  return updated;
}

/** Clear a persisted commit intent only after the authoritative server revision is confirmed. */
export async function resolveHamperWorkingDraftCommitIntent(input: {
  ownerId: string;
  draftId: string;
  requestId: string;
  collectionId: string;
  committedRevision: number;
}): Promise<HamperDraftRecord> {
  let resolved: HamperDraftRecord | undefined;
  await transact<void>(input.ownerId, 'readwrite', (drafts, active, resolve, reject) => {
    const request = drafts.get(input.draftId);
    request.onerror = () => reject(request.error ?? new Error('Không thể đọc Draft để đối chiếu commit.'));
    request.onsuccess = () => {
      const current = request.result;
      if (!validDraft(current, input.ownerId)) { reject(new Error('Draft không tồn tại hoặc không thuộc nhân viên hiện tại.')); return; }
      const intent = current.commitIntent;
      if (!intent || intent.requestId !== input.requestId ||
          (intent.collectionId !== null && intent.collectionId !== input.collectionId) ||
          (intent.collectionId === null && intent.expectedRemoteRevision !== 0)) {
        reject(new Error('Commit Intent không khớp với giao dịch cần đối chiếu.'));
        return;
      }
      if (input.committedRevision !== intent.expectedRemoteRevision + 1) {
        reject(new Error('Revision authoritative không khớp với commit intent.'));
        return;
      }
      const receipt = intent.receipt;
      if (receipt && (receipt.collectionId !== input.collectionId ||
          receipt.committedRevision !== input.committedRevision ||
          receipt.requestId !== input.requestId)) {
        reject(new Error('Persisted server receipt does not match the authoritative reconciliation.'));
        return;
      }
      const now = new Date().toISOString();
      const next: HamperDraftRecord = {
        ...current,
        baseCollectionId: input.collectionId,
        baseRemoteRevision: input.committedRevision,
        lastCommitReceipt: receipt ?? current.lastCommitReceipt ?? null,
        commitIntent: null,
        localRevision: current.localRevision + 1,
        updatedAt: now,
      };
      const write = drafts.put(next);
      write.onerror = () => reject(write.error ?? new Error('Không thể xác nhận commit intent.'));
      write.onsuccess = () => {
        const readBack = drafts.get(input.draftId);
        readBack.onerror = () => reject(readBack.error ?? new Error('Không thể xác minh commit intent đã đối chiếu.'));
        readBack.onsuccess = () => {
          if (!validDraft(readBack.result, input.ownerId) || readBack.result.commitIntent !== null ||
              readBack.result.baseRemoteRevision !== input.committedRevision) {
            reject(new Error('Xác minh đối chiếu commit intent thất bại.'));
            return;
          }
          resolved = readBack.result;
          const pointerRequest = active.get(input.ownerId);
          pointerRequest.onerror = () => reject(pointerRequest.error ?? new Error('Không thể đọc con trỏ Draft.'));
          pointerRequest.onsuccess = () => {
            if (pointerRequest.result?.draftId === input.draftId) {
              const pointer = active.put({ ownerId: input.ownerId, draftId: input.draftId, updatedAt: now } satisfies ActiveDraftRecord);
              pointer.onerror = () => reject(pointer.error ?? new Error('Không thể cập nhật Draft đang mở.'));
              pointer.onsuccess = () => resolve();
            } else resolve();
          };
        };
      };
    };
  });
  if (!resolved) throw new Error('Không thể xác nhận kết quả commit.');
  return resolved;
}

/** Release a commit intent only when Postgres returned a definitive SQLSTATE error. */
export async function rejectHamperWorkingDraftCommitIntent(input: {
  ownerId: string;
  draftId: string;
  requestId: string;
  sqlState: string;
}): Promise<HamperDraftRecord> {
  const definitiveSqlStates = new Set([
    '22023', '22P02', '22003', '23502', '23503', '23505', '23514',
    '40001', '42501', 'P0002', '55000',
  ]);
  if (!definitiveSqlStates.has(input.sqlState)) {
    throw new Error('This SQLSTATE is not in the definitive rejection allowlist; the commit outcome is not proven rejected. Keep the intent for same-request reconciliation.');
  }
  let rejected: HamperDraftRecord | undefined;
  await transact<void>(input.ownerId, 'readwrite', (drafts, active, resolve, reject) => {
    const request = drafts.get(input.draftId);
    request.onerror = () => reject(request.error ?? new Error('Không thể đọc Draft để giải phóng commit intent.'));
    request.onsuccess = () => {
      const current = request.result;
      if (!validDraft(current, input.ownerId) || current.commitIntent?.requestId !== input.requestId) {
        reject(new Error('Commit Intent không còn khớp với giao dịch bị từ chối.'));
        return;
      }
      const now = new Date().toISOString();
      const next: HamperDraftRecord = {
        ...current,
        commitIntent: null,
        localRevision: current.localRevision + 1,
        updatedAt: now,
      };
      const write = drafts.put(next);
      write.onerror = () => reject(write.error ?? new Error('Không thể giải phóng commit intent đã bị từ chối.'));
      write.onsuccess = () => {
        const readBack = drafts.get(input.draftId);
        readBack.onerror = () => reject(readBack.error ?? new Error('Không thể xác minh commit intent đã được giải phóng.'));
        readBack.onsuccess = () => {
          if (!validDraft(readBack.result, input.ownerId) || readBack.result.commitIntent !== null) {
            reject(new Error('Xác minh giải phóng commit intent thất bại.'));
            return;
          }
          rejected = readBack.result;
          const pointerRequest = active.get(input.ownerId);
          pointerRequest.onerror = () => reject(pointerRequest.error ?? new Error('Không thể đọc con trỏ Draft.'));
          pointerRequest.onsuccess = () => {
            if (pointerRequest.result?.draftId === input.draftId) {
              const pointer = active.put({ ownerId: input.ownerId, draftId: input.draftId, updatedAt: now } satisfies ActiveDraftRecord);
              pointer.onerror = () => reject(pointer.error ?? new Error('Không thể cập nhật Draft đang mở.'));
              pointer.onsuccess = () => resolve();
            } else resolve();
          };
        };
      };
    };
  });
  if (!rejected) throw new Error('Không thể giải phóng commit intent.');
  return rejected;
}

export async function activateHamperWorkingDraft(ownerId: string, draftId: string): Promise<void> {
  await transact<void>(ownerId, 'readwrite', (drafts, active, resolve, reject) => {
    const request = drafts.get(draftId);
    request.onerror = () => reject(request.error ?? new Error('Không thể kiểm tra bản nháp cần mở.'));
    request.onsuccess = () => {
      if (!validDraft(request.result, ownerId)) { reject(new Error('Bản nháp không tồn tại hoặc không thuộc nhân viên hiện tại.')); return; }
      const now = new Date().toISOString();
      const current = request.result as HamperDraftRecord;
      const lastSelectedGiftSetId = current.lastSelectedGiftSetId && current.collection.giftSets.some((set) => set.giftSetId === current.lastSelectedGiftSetId)
        ? current.lastSelectedGiftSetId
        : current.collection.giftSets[0]?.giftSetId ?? null;
      const next = { ...current, lastOpenedAt: now, lastSelectedGiftSetId };
      const write = drafts.put(next);
      write.onerror = () => reject(write.error ?? new Error('Không thể cập nhật thời điểm mở bản nháp.'));
      write.onsuccess = () => {
        const pointer = active.put({ ownerId, draftId, updatedAt: now } satisfies ActiveDraftRecord);
        pointer.onerror = () => reject(pointer.error ?? new Error('Không thể mở bản nháp Hamper.'));
        pointer.onsuccess = () => resolve();
      };
    };
  });
}


/** Persist per-draft navigation context without changing the business-content revision. */
export async function updateHamperWorkingDraftContext(input: {
  ownerId: string;
  draftId: string;
  expectedLocalRevision: number;
  selectedGiftSetId: string | null;
}): Promise<HamperDraftRecord> {
  let updated: HamperDraftRecord | undefined;
  await transact<void>(input.ownerId, 'readwrite', (drafts, _active, resolve, reject) => {
    const request = drafts.get(input.draftId);
    request.onerror = () => reject(request.error ?? new Error('Không thể đọc ngữ cảnh bản nháp.'));
    request.onsuccess = () => {
      const current = request.result;
      if (!validDraft(current, input.ownerId)) { reject(new Error('Bản nháp không tồn tại hoặc không thuộc nhân viên hiện tại.')); return; }
      if (current.localRevision !== input.expectedLocalRevision) { reject(new Error('HAMper_LOCAL_REVISION_CONFLICT')); return; }
      if (input.selectedGiftSetId !== null && !current.collection.giftSets.some((set) => set.giftSetId === input.selectedGiftSetId)) {
        reject(new Error('Bộ quà đã chọn không còn thuộc bản nháp này.'));
        return;
      }
      const next: HamperDraftRecord = {
        ...current,
        lastSelectedGiftSetId: input.selectedGiftSetId,
        lastOpenedAt: new Date().toISOString(),
      };
      const write = drafts.put(next);
      write.onerror = () => reject(write.error ?? new Error('Không thể lưu ngữ cảnh bản nháp.'));
      write.onsuccess = () => {
        const verify = drafts.get(input.draftId);
        verify.onerror = () => reject(verify.error ?? new Error('Không thể xác minh ngữ cảnh bản nháp.'));
        verify.onsuccess = () => {
          if (!validDraft(verify.result, input.ownerId) || verify.result.localRevision !== current.localRevision ||
              verify.result.lastSelectedGiftSetId !== input.selectedGiftSetId) {
            reject(new Error('Xác minh ngữ cảnh bản nháp thất bại.'));
            return;
          }
          updated = verify.result;
          resolve();
        };
      };
    };
  });
  if (!updated) throw new Error('Không thể xác nhận ngữ cảnh bản nháp.');
  return updated;
}

export async function deleteHamperWorkingDraft(ownerId: string, draftId: string, expectedLocalRevision?: number): Promise<void> {
  await transact<void>(ownerId, 'readwrite', (drafts, active, resolve, reject) => {
    const request = drafts.get(draftId);
    request.onerror = () => reject(request.error ?? new Error('Không thể kiểm tra bản nháp cần xóa.'));
    request.onsuccess = () => {
      const current = request.result;
      if (!validDraft(current, ownerId)) { reject(new Error('Không thể tìm thấy bản nháp hợp lệ thuộc nhân viên hiện tại.')); return; }
      if (expectedLocalRevision !== undefined && current.localRevision !== expectedLocalRevision) { reject(new Error('HAMper_LOCAL_REVISION_CONFLICT')); return; }
      if (current?.commitIntent) { reject(new Error('Bản nháp có commit chưa được xác định kết quả; phải đối chiếu máy chủ trước khi xóa.')); return; }
      const remove = drafts.delete(draftId);
      remove.onerror = () => reject(remove.error ?? new Error('Không thể xóa bản nháp Hamper.'));
      remove.onsuccess = () => {
        const pointerRequest = active.get(ownerId);
        pointerRequest.onerror = () => reject(pointerRequest.error ?? new Error('Không thể đọc con trỏ bản nháp.'));
        pointerRequest.onsuccess = () => {
          if (pointerRequest.result?.draftId === draftId) {
            const clear = active.delete(ownerId);
            clear.onerror = () => reject(clear.error ?? new Error('Không thể xóa con trỏ bản nháp.'));
            clear.onsuccess = () => resolve();
          } else resolve();
        };
      };
    };
  });
}
