/**
 * Domain-facing Hamper Working Session commands.
 *
 * The v5 IndexedDB stores retain their historical physical names during compatibility
 * rollout. This adapter is the only feature boundary that maps the opaque persisted
 * draftId key to a Working Session ID. Working Sessions are device-local recovery
 * envelopes, not shared business objects.
 */
import {
  activateHamperWorkingDraft,
  createHamperWorkingDraft,
  deleteHamperWorkingDraft,
  getActiveHamperWorkingDraft,
  getHamperDraftMigrationStatus,
  getHamperWorkingDraft,
  getHamperQuarantinedDraft,
  listHamperDraftLibrary,
  restoreHamperQuarantinedDraft,
  saveHamperWorkingDraft,
  updateHamperWorkingDraftContext,
  updateHamperWorkingDraftCommitIntent,
  resolveHamperWorkingDraftCommitIntent,
  rejectHamperWorkingDraftCommitIntent,
  type HamperDraftCollection,
  type HamperDraftGiftSet,
  type HamperDraftLine,
  type HamperDraftRecord,
  type HamperDraftCommitIntent,
  type HamperCommitReceipt,
  type HamperQuarantinedDraftSummary,
} from './hamperDraftStore';

export type WorkingCollection = HamperDraftCollection;
export type WorkingGiftSet = HamperDraftGiftSet;
export type WorkingProductLine = HamperDraftLine;
export type WorkingCommitIntent = HamperDraftCommitIntent;
export type WorkingCommitReceipt = HamperCommitReceipt;

export type WorkingSessionRecord = Omit<HamperDraftRecord, 'draftId' | 'legacyState'> & {
  workingSessionId: string;
};

export type WorkingSessionMigrationStatus = {
  ownerId: string;
  status: 'migrated' | 'needs-recovery';
  migratedWorkingSessionId?: string;
  legacyRecordRetained: true;
  updatedAt: string;
};

export type WorkingSessionQuarantineSummary = Omit<HamperQuarantinedDraftSummary, 'originalDraftId'> & {
  originalWorkingSessionId: string;
};

export type WorkingSessionQuarantineRecord = {
  ownerId: string;
  originalWorkingSessionId: string;
  capturedAt: string;
  reason: string;
  rawRecord: unknown;
};

function fromStored(record: HamperDraftRecord | undefined): WorkingSessionRecord | undefined {
  if (!record) return undefined;
  const { draftId, legacyState: _legacyState, ...session } = record;
  return { ...session, workingSessionId: draftId };
}

function toStoredSessionId(workingSessionId: string): string {
  if (!workingSessionId.trim()) throw new Error('Working Session ID is required.');
  return workingSessionId;
}

export async function listWorkingSessions(ownerId: string): Promise<{
  sessions: WorkingSessionRecord[];
  quarantinedSessions: WorkingSessionQuarantineSummary[];
}> {
  if (!ownerId.trim()) return { sessions: [], quarantinedSessions: [] };
  const result = await listHamperDraftLibrary(ownerId);
  return {
    sessions: result.drafts.map((record) => fromStored(record)!),
    quarantinedSessions: result.quarantined.map(({ originalDraftId, ...entry }) => ({
      ...entry,
      originalWorkingSessionId: originalDraftId,
    })),
  };
}

export async function getWorkingSession(ownerId: string, workingSessionId: string): Promise<WorkingSessionRecord | undefined> {
  return fromStored(await getHamperWorkingDraft(ownerId, toStoredSessionId(workingSessionId)));
}

export async function getActiveWorkingSession(ownerId: string): Promise<WorkingSessionRecord | undefined> {
  return fromStored(await getActiveHamperWorkingDraft(ownerId));
}

export async function startWorkingSession(input: {
  ownerId: string;
  collection: WorkingCollection;
  workingSessionId?: string;
}): Promise<WorkingSessionRecord> {
  const created = await createHamperWorkingDraft({
    ownerId: input.ownerId,
    collection: input.collection,
    ...(input.workingSessionId ? { draftId: input.workingSessionId } : {}),
  });
  return fromStored(created)!;
}

export async function checkpointWorkingSession(input: {
  ownerId: string;
  workingSessionId: string;
  expectedLocalRevision: number;
  collection: WorkingCollection;
  lastSelectedGiftSetId?: string | null;
  commitIntent?: WorkingCommitIntent | null;
}): Promise<WorkingSessionRecord> {
  const saved = await saveHamperWorkingDraft({
    ownerId: input.ownerId,
    draftId: toStoredSessionId(input.workingSessionId),
    expectedLocalRevision: input.expectedLocalRevision,
    collection: input.collection,
    lastSelectedGiftSetId: input.lastSelectedGiftSetId,
    commitIntent: input.commitIntent,
  });
  return fromStored(saved)!;
}

export async function activateWorkingSession(ownerId: string, workingSessionId: string): Promise<void> {
  return activateHamperWorkingDraft(ownerId, toStoredSessionId(workingSessionId));
}

export async function updateWorkingSessionContext(input: {
  ownerId: string;
  workingSessionId: string;
  expectedLocalRevision: number;
  selectedGiftSetId: string | null;
}): Promise<WorkingSessionRecord> {
  const updated = await updateHamperWorkingDraftContext({
    ownerId: input.ownerId,
    draftId: toStoredSessionId(input.workingSessionId),
    expectedLocalRevision: input.expectedLocalRevision,
    selectedGiftSetId: input.selectedGiftSetId,
  });
  return fromStored(updated)!;
}

export async function abandonWorkingSession(
  ownerId: string,
  workingSessionId: string,
  expectedLocalRevision?: number,
): Promise<void> {
  return deleteHamperWorkingDraft(ownerId, toStoredSessionId(workingSessionId), expectedLocalRevision);
}

export async function getWorkingSessionMigrationStatus(ownerId: string): Promise<WorkingSessionMigrationStatus | undefined> {
  const status = await getHamperDraftMigrationStatus(ownerId);
  if (!status) return undefined;
  return {
    ownerId: status.ownerId,
    status: status.status,
    ...(status.migratedDraftId ? { migratedWorkingSessionId: status.migratedDraftId } : {}),
    legacyRecordRetained: status.legacyRecordRetained,
    updatedAt: status.updatedAt,
  };
}

export async function getWorkingSessionQuarantine(
  ownerId: string,
  quarantineId: string,
): Promise<WorkingSessionQuarantineRecord | undefined> {
  const record = await getHamperQuarantinedDraft(ownerId, quarantineId);
  if (!record || record.ownerId !== ownerId) return undefined;
  return {
    ownerId,
    originalWorkingSessionId: record.originalDraftId,
    capturedAt: record.capturedAt,
    reason: record.reason,
    rawRecord: record.rawRecord,
  };
}

export async function restoreWorkingSessionQuarantine(
  ownerId: string,
  quarantineId: string,
): Promise<WorkingSessionRecord> {
  return fromStored(await restoreHamperQuarantinedDraft(ownerId, quarantineId))!;
}

export async function persistWorkingCommitRecovery(input: {
  ownerId: string;
  workingSessionId: string;
  requestId: string;
  payloadFingerprint: string;
  frozenPayload?: unknown;
  receipt?: WorkingCommitReceipt;
}): Promise<WorkingSessionRecord> {
  return fromStored(await updateHamperWorkingDraftCommitIntent({
    ownerId: input.ownerId,
    draftId: toStoredSessionId(input.workingSessionId),
    requestId: input.requestId,
    payloadFingerprint: input.payloadFingerprint,
    frozenPayload: input.frozenPayload,
    receipt: input.receipt,
  }))!;
}

export async function resolveWorkingCommitIntent(input: {
  ownerId: string;
  workingSessionId: string;
  requestId: string;
  collectionId: string;
  committedRevision: number;
}): Promise<WorkingSessionRecord> {
  return fromStored(await resolveHamperWorkingDraftCommitIntent({
    ownerId: input.ownerId,
    draftId: toStoredSessionId(input.workingSessionId),
    requestId: input.requestId,
    collectionId: input.collectionId,
    committedRevision: input.committedRevision,
  }))!;
}

export async function rejectWorkingCommitIntent(input: {
  ownerId: string;
  workingSessionId: string;
  requestId: string;
  sqlState: string;
}): Promise<WorkingSessionRecord> {
  return fromStored(await rejectHamperWorkingDraftCommitIntent({
    ownerId: input.ownerId,
    draftId: toStoredSessionId(input.workingSessionId),
    requestId: input.requestId,
    sqlState: input.sqlState,
  }))!;
}
