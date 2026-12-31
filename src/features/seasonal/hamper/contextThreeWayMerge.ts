import type {
  DisplayContextEditMetadata,
  DisplayContextWorkingSnapshot,
  DisplayContextWorkingState,
  DisplayGiftSetWorkingState,
} from './contextWorkingModel';
import type { DisplayWorkingLine } from './displayHamperData';

export type ContextMergeConflict = {
  id: string;
  scope: 'context' | 'gift-set' | 'line';
  giftSetId?: string;
  rowId?: string;
  field: string;
  label: string;
  baseValue: unknown;
  localValue: unknown;
  remoteValue: unknown;
};

export type ContextThreeWayMergeResult = {
  context: DisplayContextWorkingState;
  conflicts: ContextMergeConflict[];
  remoteEditBase: DisplayContextEditMetadata;
};

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    return Object.fromEntries(
      Object.keys(record).sort().map((key) => [key, stableValue(record[key])]),
    );
  }
  return value;
}

function equalValue(left: unknown, right: unknown): boolean {
  return JSON.stringify(stableValue(left)) === JSON.stringify(stableValue(right));
}

function copyLine(line: DisplayWorkingLine): DisplayWorkingLine {
  return { ...line };
}

function copyGiftSet(giftSet: DisplayGiftSetWorkingState): DisplayGiftSetWorkingState {
  return { ...giftSet, lines: giftSet.lines.map(copyLine) };
}

export function snapshotWorkingContext(context: DisplayContextWorkingState): DisplayContextWorkingSnapshot {
  return {
    requestedHamperQuantity: context.requestedHamperQuantity,
    budgetPerHamper: context.budgetPerHamper,
    giftSets: context.giftSets.map(copyGiftSet),
  };
}

function conflict(
  conflicts: ContextMergeConflict[],
  entry: Omit<ContextMergeConflict, 'id'>,
): void {
  conflicts.push({
    ...entry,
    id: [entry.scope, entry.giftSetId ?? '', entry.rowId ?? '', entry.field].join('|'),
  });
}

function mergeScalar<T>(
  conflicts: ContextMergeConflict[],
  scope: ContextMergeConflict['scope'],
  giftSetId: string | undefined,
  rowId: string | undefined,
  field: string,
  label: string,
  baseValue: T,
  localValue: T,
  remoteValue: T,
): T {
  if (equalValue(localValue, baseValue)) return remoteValue;
  if (equalValue(remoteValue, baseValue) || equalValue(localValue, remoteValue)) return localValue;
  conflict(conflicts, {
    scope,
    giftSetId,
    rowId,
    field,
    label,
    baseValue,
    localValue,
    remoteValue,
  });
  return localValue;
}

function mergeLine(
  giftSetId: string,
  base: DisplayWorkingLine,
  local: DisplayWorkingLine,
  remote: DisplayWorkingLine,
  conflicts: ContextMergeConflict[],
): DisplayWorkingLine {
  const fields: Array<keyof DisplayWorkingLine> = [
    'name',
    'goldcode',
    'barcode',
    'quantity',
    'appliedUnitPrice',
    'regularUnitPrice',
    'discountPercentage',
    'rawDisplayPrice',
    'promotionNote',
    'pricePresentation',
    'committedLineId',
    'sourceFingerprint',
    'stockAtSelection',
    'sourceMissing',
    'sourceChanged',
    'collectionState',
  ];
  const merged: DisplayWorkingLine = { ...local };
  for (const field of fields) {
    (merged as unknown as Record<string, unknown>)[field] = mergeScalar(
      conflicts,
      'line',
      giftSetId,
      local.rowId,
      String(field),
      'Sản phẩm ' + local.name + ' · ' + String(field),
      base[field],
      local[field],
      remote[field],
    );
  }
  return merged;
}

function mergeLines(
  giftSetId: string,
  baseLines: readonly DisplayWorkingLine[],
  localLines: readonly DisplayWorkingLine[],
  remoteLines: readonly DisplayWorkingLine[],
  conflicts: ContextMergeConflict[],
): DisplayWorkingLine[] {
  const base = new Map(baseLines.map((line) => [line.rowId, line]));
  const local = new Map(localLines.map((line) => [line.rowId, line]));
  const remote = new Map(remoteLines.map((line) => [line.rowId, line]));
  const rowIds = [...new Set([...base.keys(), ...local.keys(), ...remote.keys()])];
  const result: DisplayWorkingLine[] = [];

  for (const rowId of rowIds) {
    const b = base.get(rowId);
    const l = local.get(rowId);
    const r = remote.get(rowId);

    if (!b) {
      if (l && r) {
        if (equalValue(l, r)) result.push(copyLine(l));
        else {
          conflict(conflicts, {
            scope: 'line', giftSetId, rowId, field: '$exists',
            label: 'Sản phẩm ' + l.name + ' được thêm đồng thời với nội dung khác nhau',
            baseValue: null, localValue: l, remoteValue: r,
          });
          result.push(copyLine(l));
        }
      } else if (l) result.push(copyLine(l));
      else if (r) result.push(copyLine(r));
      continue;
    }

    if (!l && !r) continue;
    if (!l && r) {
      if (!equalValue(r, b)) {
        conflict(conflicts, {
          scope: 'line', giftSetId, rowId, field: '$exists',
          label: 'Sản phẩm ' + r.name + ' đã bị xóa ở bản đang sửa nhưng được thay đổi trên máy chủ',
          baseValue: b, localValue: null, remoteValue: r,
        });
        result.push(copyLine(r));
      }
      continue;
    }
    if (l && !r) {
      if (!equalValue(l, b)) {
        conflict(conflicts, {
          scope: 'line', giftSetId, rowId, field: '$exists',
          label: 'Sản phẩm ' + l.name + ' được sửa trong khi máy chủ đã xóa',
          baseValue: b, localValue: l, remoteValue: null,
        });
        result.push(copyLine(l));
      }
      continue;
    }
    result.push(mergeLine(giftSetId, b, l!, r!, conflicts));
  }
  return result;
}

function mergeGiftSet(
  base: DisplayGiftSetWorkingState,
  local: DisplayGiftSetWorkingState,
  remote: DisplayGiftSetWorkingState,
  conflicts: ContextMergeConflict[],
): DisplayGiftSetWorkingState {
  const merged: DisplayGiftSetWorkingState = { ...local };
  const fields: Array<keyof Pick<DisplayGiftSetWorkingState, 'name' | 'physicalQuantity' | 'budgetOverridePerHamper'>> = [
    'name', 'physicalQuantity', 'budgetOverridePerHamper',
  ];
  for (const field of fields) {
    (merged as unknown as Record<string, unknown>)[field] = mergeScalar(
      conflicts,
      'gift-set',
      local.id,
      undefined,
      String(field),
      'Gift Set ' + local.name + ' · ' + String(field),
      base[field],
      local[field],
      remote[field],
    );
  }
  merged.lines = mergeLines(local.id, base.lines, local.lines, remote.lines, conflicts);
  return merged;
}

function mergeGiftSets(
  baseSets: readonly DisplayGiftSetWorkingState[],
  localSets: readonly DisplayGiftSetWorkingState[],
  remoteSets: readonly DisplayGiftSetWorkingState[],
  conflicts: ContextMergeConflict[],
): DisplayGiftSetWorkingState[] {
  const base = new Map(baseSets.map((giftSet) => [giftSet.id, giftSet]));
  const local = new Map(localSets.map((giftSet) => [giftSet.id, giftSet]));
  const remote = new Map(remoteSets.map((giftSet) => [giftSet.id, giftSet]));
  const ids = [...new Set([...base.keys(), ...local.keys(), ...remote.keys()])];
  const result: DisplayGiftSetWorkingState[] = [];

  for (const id of ids) {
    const b = base.get(id);
    const l = local.get(id);
    const r = remote.get(id);

    if (!b) {
      if (l && r) {
        if (equalValue(l, r)) result.push(copyGiftSet(l));
        else {
          conflict(conflicts, {
            scope: 'gift-set', giftSetId: id, field: '$exists',
            label: 'Gift Set ' + l.name + ' được tạo đồng thời với nội dung khác nhau',
            baseValue: null, localValue: l, remoteValue: r,
          });
          result.push(copyGiftSet(l));
        }
      } else if (l) result.push(copyGiftSet(l));
      else if (r) result.push(copyGiftSet(r));
      continue;
    }

    if (!l && !r) continue;
    if (!l && r) {
      if (!equalValue(r, b)) {
        conflict(conflicts, {
          scope: 'gift-set', giftSetId: id, field: '$exists',
          label: 'Gift Set ' + r.name + ' bị xóa ở bản đang sửa nhưng được thay đổi trên máy chủ',
          baseValue: b, localValue: null, remoteValue: r,
        });
        result.push(copyGiftSet(r));
      }
      continue;
    }
    if (l && !r) {
      if (!equalValue(l, b)) {
        conflict(conflicts, {
          scope: 'gift-set', giftSetId: id, field: '$exists',
          label: 'Gift Set ' + l.name + ' được sửa trong khi máy chủ đã xóa',
          baseValue: b, localValue: l, remoteValue: null,
        });
        result.push(copyGiftSet(l));
      }
      continue;
    }
    result.push(mergeGiftSet(b, l!, r!, conflicts));
  }
  return result;
}

export function mergeCommittedContextThreeWay(
  base: DisplayContextWorkingSnapshot,
  local: DisplayContextWorkingState,
  remote: DisplayContextWorkingState,
  remoteRevision: number,
): ContextThreeWayMergeResult {
  const conflicts: ContextMergeConflict[] = [];
  const requestedHamperQuantity = mergeScalar(
    conflicts, 'context', undefined, undefined, 'requestedHamperQuantity', 'Số lượng Hamper yêu cầu',
    base.requestedHamperQuantity, local.requestedHamperQuantity, remote.requestedHamperQuantity,
  );
  const budgetPerHamper = mergeScalar(
    conflicts, 'context', undefined, undefined, 'budgetPerHamper', 'Ngân sách mỗi Hamper',
    base.budgetPerHamper, local.budgetPerHamper, remote.budgetPerHamper,
  );
  const giftSets = mergeGiftSets(base.giftSets, local.giftSets, remote.giftSets, conflicts);
  const activeGiftSetId = giftSets.some((giftSet) => giftSet.id === local.activeGiftSetId)
    ? local.activeGiftSetId
    : giftSets[0]?.id ?? null;
  const remoteEditBase: DisplayContextEditMetadata = {
    contextId: remote.id,
    baseRevision: remoteRevision,
    base: snapshotWorkingContext(remote),
  };
  return {
    context: {
      ...local,
      id: remote.id,
      requestedHamperQuantity,
      budgetPerHamper,
      activeGiftSetId,
      giftSets,
      edit: remoteEditBase,
    },
    conflicts,
    remoteEditBase,
  };
}

/** Apply one explicit employee choice to the automatically merged aggregate. */
export function applyContextMergeConflictChoice(
  context: DisplayContextWorkingState,
  conflictItem: ContextMergeConflict,
  choice: 'local' | 'remote',
): DisplayContextWorkingState {
  const value = choice === 'local' ? conflictItem.localValue : conflictItem.remoteValue;
  if (conflictItem.scope === 'context') {
    if (conflictItem.field === 'requestedHamperQuantity') {
      return { ...context, requestedHamperQuantity: value as number | null };
    }
    if (conflictItem.field === 'budgetPerHamper') {
      return { ...context, budgetPerHamper: value as number | null };
    }
    return context;
  }

  if (conflictItem.scope === 'gift-set') {
    if (!conflictItem.giftSetId) return context;
    if (conflictItem.field === '$exists') {
      const giftSets = context.giftSets.filter((giftSet) => giftSet.id !== conflictItem.giftSetId);
      if (value) giftSets.push(copyGiftSet(value as DisplayGiftSetWorkingState));
      return {
        ...context,
        giftSets,
        activeGiftSetId: giftSets.some((giftSet) => giftSet.id === context.activeGiftSetId)
          ? context.activeGiftSetId : giftSets[0]?.id ?? null,
      };
    }
    return {
      ...context,
      giftSets: context.giftSets.map((giftSet) => giftSet.id === conflictItem.giftSetId
        ? { ...giftSet, [conflictItem.field]: value }
        : giftSet),
    };
  }

  if (!conflictItem.giftSetId || !conflictItem.rowId) return context;
  return {
    ...context,
    giftSets: context.giftSets.map((giftSet) => {
      if (giftSet.id !== conflictItem.giftSetId) return giftSet;
      if (conflictItem.field === '$exists') {
        const lines = giftSet.lines.filter((line) => line.rowId !== conflictItem.rowId);
        if (value) lines.push(copyLine(value as DisplayWorkingLine));
        return { ...giftSet, lines };
      }
      return {
        ...giftSet,
        lines: giftSet.lines.map((line) => line.rowId === conflictItem.rowId
          ? { ...line, [conflictItem.field]: value }
          : line),
      };
    }),
  };
}
