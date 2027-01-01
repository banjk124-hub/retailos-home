import type { CompositionLine, CompositionSummary } from './compositionModel';
import { buildReview, type ReviewIssue, type ReviewLine } from './reviewModel';

export type HamperGiftSetDraft = {
  id: string;
  name: string;
  physicalQuantity: number;
  budgetOverridePerHamper: number | null;
  /** Product Line quantity is per physical Hamper. */
  lines: readonly CompositionLine[];
};

/** Local Review draft; Customer/destination fields are intentionally excluded. */
export type HamperWorkingContextDraft = {
  id: string;
  requestedHamperQuantity: number | null;
  budgetPerHamper: number | null;
  giftSets: readonly HamperGiftSetDraft[];
};

type ContextIssueCode =
  | 'CONTEXT_ID_INVALID'
  | 'CONTEXT_EMPTY'
  | 'GIFT_SET_ID_DUPLICATE'
  | 'GIFT_SET_EMPTY'
  | 'GIFT_SET_QUANTITY_INVALID'
  | 'REQUESTED_QUANTITY_INVALID'
  | 'BUDGET_INVALID'
  | 'CONTEXT_TOTAL_OVERFLOW'
  | 'DEMAND_OVERFLOW'
  | 'PRODUCT_IDENTITY_CONFLICT'
  | 'DUPLICATE_PRODUCT_LINE';

export type ContextReviewIssue = Omit<ReviewIssue, 'code'> & {
  code: ReviewIssue['code'] | ContextIssueCode;
  giftSetId: string | null;
  giftSetName: string | null;
};

export type ContextReviewLine = ReviewLine & {
  giftSetId: string;
  giftSetName: string;
  physicalQuantity: number;
  requiredQuantity: number | null;
  extendedLineTotal: number | null;
  goldcode: string;
  barcode: string;
};

export type GiftSetReviewProjection = {
  id: string;
  name: string;
  physicalQuantity: number;
  perHamperSummary: CompositionSummary;
  effectiveBudgetPerHamper: number | null;
  extendedQuantity: number | null;
  extendedTotal: number | null;
  lines: ContextReviewLine[];
};

export type ProductDemandProjection = {
  rowId: string;
  name: string;
  goldcode: string;
  barcode: string;
  requiredQuantity: number | null;
  sourceResolved: boolean;
  identityConflict: boolean;
  sourceFingerprint: string;
  giftSetIds: string[];
};

export type ContextReviewProjection = {
  contextId: string;
  summary: CompositionSummary & {
    giftSetCount: number;
    physicalHamperCount: number;
    requestedHamperQuantity: number | null;
    quantityVariance: number | null;
  };
  giftSets: GiftSetReviewProjection[];
  lines: ContextReviewLine[];
  issues: ContextReviewIssue[];
  blockingCount: number;
  warningCount: number;
  infoCount: number;
  isLocallyReviewable: boolean;
  productDemand: ProductDemandProjection[];
};

const positiveSafeInt = (value: number) => Number.isSafeInteger(value) && value > 0;
const nonNegativeVnd = (value: number) => Number.isSafeInteger(value) && value >= 0;
const quantityProduct = (a: number, b: number) => {
  const value = a * b;
  return positiveSafeInt(a) && positiveSafeInt(b) && Number.isSafeInteger(value) ? value : null;
};
const quantitySum = (a: number, b: number) => {
  const value = a + b;
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
};
const moneyProduct = (a: number, b: number) => {
  const value = a * b;
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
};
const moneySum = (a: number, b: number) => {
  const value = a + b;
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
};

function contextIssue(
  code: ContextReviewIssue['code'],
  severity: ReviewIssue['severity'],
  message: string,
  actionHint: string,
  giftSetId: string | null = null,
  giftSetName: string | null = null,
  rowId: string | null = null,
): ContextReviewIssue {
  return { code, severity, message, actionHint, giftSetId, giftSetName, rowId };
}

/** Gift Set compositions stay distinct; only cross-set product demand aggregates. */
export function buildHamperWorkingContextReview(context: HamperWorkingContextDraft): ContextReviewProjection {
  const issues: ContextReviewIssue[] = [];
  const giftSets: GiftSetReviewProjection[] = [];
  const lines: ContextReviewLine[] = [];
  const demand = new Map<string, ProductDemandProjection>();
  const seenGiftSetIds = new Set<string>();
  let physicalHamperCount = 0;
  let physicalCountValid = true;
  let itemCount = 0;
  let lineCount = 0;
  let unresolvedCount = 0;
  let invalidQuantityCount = 0;
  let total = 0;
  let totalValid = true;

  if (!context.id.trim()) issues.push(contextIssue('CONTEXT_ID_INVALID', 'blocking',
    'Working Context chưa có định danh ổn định.', 'Khởi tạo lại phiên làm việc.'));
  if (context.giftSets.length === 0) issues.push(contextIssue('CONTEXT_EMPTY', 'info',
    'Context chưa có cấu hình Hamper.', 'Tạo ít nhất một cấu hình Hamper.'));
  const requestedValid = context.requestedHamperQuantity === null || positiveSafeInt(context.requestedHamperQuantity);
  if (!requestedValid) issues.push(contextIssue('REQUESTED_QUANTITY_INVALID', 'blocking',
    'Số lượng Hamper yêu cầu phải là số nguyên dương.', 'Kiểm tra lại số lượng yêu cầu.'));
  const contextBudgetValid = context.budgetPerHamper === null || nonNegativeVnd(context.budgetPerHamper);
  if (!contextBudgetValid) issues.push(contextIssue('BUDGET_INVALID', 'blocking',
    'Ngân sách tham chiếu của Context không hợp lệ.', 'Kiểm tra lại ngân sách mỗi Hamper.'));

  for (const [index, giftSet] of context.giftSets.entries()) {
    const id = giftSet.id.trim();
    const name = giftSet.name.trim() || 'Cấu hình ' + (index + 1);
    if (!id || seenGiftSetIds.has(id)) issues.push(contextIssue('GIFT_SET_ID_DUPLICATE', 'blocking',
      'Cấu hình Hamper thiếu định danh hoặc bị trùng.', 'Tạo định danh riêng cho từng cấu hình.', id || null, name));
    if (id) seenGiftSetIds.add(id);

    if (giftSet.lines.length === 0) issues.push(contextIssue('GIFT_SET_EMPTY', 'blocking',
      'Cấu hình Hamper chưa có sản phẩm.', 'Thêm ít nhất một sản phẩm hoặc xóa cấu hình Hamper rỗng.', id || null, name));

    const countValid = positiveSafeInt(giftSet.physicalQuantity);
    if (!countValid) {
      physicalCountValid = false;
      invalidQuantityCount += 1;
      issues.push(contextIssue('GIFT_SET_QUANTITY_INVALID', 'blocking',
        'Số lượng Hamper vật lý phải là số nguyên dương.', 'Điều chỉnh số lượng cấu hình.', id || null, name));
    } else {
      const next = quantitySum(physicalHamperCount, giftSet.physicalQuantity);
      if (next === null) {
        physicalCountValid = false;
        issues.push(contextIssue('CONTEXT_TOTAL_OVERFLOW', 'blocking',
          'Tổng số Hamper vật lý vượt giới hạn tính toán an toàn.', 'Kiểm tra số lượng các cấu hình.', id || null, name));
      } else physicalHamperCount = next;
    }

    const overrideValid = giftSet.budgetOverridePerHamper === null || nonNegativeVnd(giftSet.budgetOverridePerHamper);
    if (!overrideValid) issues.push(contextIssue('BUDGET_INVALID', 'blocking',
      'Ngân sách ghi đè của cấu hình không hợp lệ.', 'Kiểm tra ngân sách mỗi Hamper.', id || null, name));
    const effectiveBudgetPerHamper = overrideValid
      ? giftSet.budgetOverridePerHamper ?? (contextBudgetValid ? context.budgetPerHamper : null)
      : null;

    const perHamper = buildReview(giftSet.lines);
    for (const entry of perHamper.issues) issues.push({
      ...entry, giftSetId: id || null, giftSetName: name,
    });
    lineCount += perHamper.summary.lineCount;
    unresolvedCount += perHamper.summary.unresolvedCount;
    invalidQuantityCount += perHamper.summary.invalidQuantityCount;

    const extendedQuantity = countValid
      ? quantityProduct(perHamper.summary.itemCount, giftSet.physicalQuantity)
      : null;
    if (countValid && extendedQuantity === null && perHamper.summary.itemCount > 0) {
      issues.push(contextIssue('DEMAND_OVERFLOW', 'blocking',
        'Tổng nhu cầu sản phẩm của cấu hình vượt giới hạn tính toán an toàn.', 'Kiểm tra số lượng sản phẩm và số lượng Hamper.', id || null, name));
    } else if (extendedQuantity !== null) {
      const next = quantitySum(itemCount, extendedQuantity);
      if (next === null) issues.push(contextIssue('DEMAND_OVERFLOW', 'blocking',
        'Tổng nhu cầu sản phẩm của Context vượt giới hạn tính toán an toàn.', 'Kiểm tra số lượng các cấu hình.', id || null, name));
      else itemCount = next;
    }

    const extendedTotal = countValid && perHamper.summary.total !== null
      ? moneyProduct(perHamper.summary.total, giftSet.physicalQuantity)
      : null;
    if (countValid && perHamper.summary.total !== null && extendedTotal === null) {
      totalValid = false;
      issues.push(contextIssue('CONTEXT_TOTAL_OVERFLOW', 'blocking',
        'Tổng giá trị cấu hình vượt giới hạn tính toán an toàn.', 'Kiểm tra đơn giá và số lượng Hamper.', id || null, name));
    } else if (extendedTotal !== null) {
      const next = moneySum(total, extendedTotal);
      if (next === null) {
        totalValid = false;
        issues.push(contextIssue('CONTEXT_TOTAL_OVERFLOW', 'blocking',
          'Tổng giá trị Context vượt giới hạn tính toán an toàn.', 'Kiểm tra đơn giá và số lượng các cấu hình.', id || null, name));
      } else total = next;
    } else totalValid = false;

    const setLines: ContextReviewLine[] = [];
    const seenRows = new Set<string>();
    for (let lineIndex = 0; lineIndex < perHamper.lines.length; lineIndex += 1) {
      const reviewLine = perHamper.lines[lineIndex];
      const sourceLine = giftSet.lines[lineIndex];
      if (seenRows.has(reviewLine.rowId)) issues.push(contextIssue('DUPLICATE_PRODUCT_LINE', 'blocking',
        'Một cấu hình có nhiều dòng cho cùng sản phẩm nguồn.', 'Gộp số lượng về một Product Line.', id || null, name, reviewLine.rowId));
      seenRows.add(reviewLine.rowId);

      const requiredQuantity = countValid && positiveSafeInt(reviewLine.quantity)
        ? quantityProduct(reviewLine.quantity, giftSet.physicalQuantity)
        : null;
      if (countValid && positiveSafeInt(reviewLine.quantity) && requiredQuantity === null) {
        issues.push(contextIssue('DEMAND_OVERFLOW', 'blocking',
          'Nhu cầu sản phẩm vượt giới hạn tính toán an toàn.', 'Kiểm tra số lượng Product Line và số lượng Hamper.', id || null, name, reviewLine.rowId));
      }
      const extendedLineTotal = requiredQuantity !== null && reviewLine.lineTotal !== null
        ? moneyProduct(reviewLine.lineTotal, giftSet.physicalQuantity)
        : null;
      const contextLine: ContextReviewLine = {
        ...reviewLine,
        giftSetId: id || 'invalid-gift-set-' + index,
        giftSetName: name,
        physicalQuantity: giftSet.physicalQuantity,
        requiredQuantity,
        extendedLineTotal,
        goldcode: sourceLine?.goldcode ?? '',
        barcode: sourceLine?.barcode ?? '',
      };
      setLines.push(contextLine);
      lines.push(contextLine);

      const rowId = reviewLine.rowId.trim();
      if (!rowId) {
        issues.push(contextIssue('PRODUCT_IDENTITY_CONFLICT', 'blocking',
          'Product Line không có định danh nguồn ổn định.', 'Đối chiếu lại sản phẩm trong danh mục.', id || null, name));
        continue;
      }
      const existing = demand.get(rowId);
      if (!existing) {
        demand.set(rowId, {
          rowId, name: reviewLine.name, goldcode: contextLine.goldcode, barcode: contextLine.barcode,
          requiredQuantity, sourceResolved: reviewLine.sourceStatus === 'available',
          identityConflict: false, sourceFingerprint: sourceLine.sourceFingerprint, giftSetIds: id ? [id] : [],
        });
      } else {
        const identityConflict = Boolean(
          (existing.goldcode && contextLine.goldcode && existing.goldcode !== contextLine.goldcode)
          || (existing.barcode && contextLine.barcode && existing.barcode !== contextLine.barcode),
        );
        if (identityConflict) {
          existing.identityConflict = true;
          existing.requiredQuantity = null;
          existing.sourceResolved = false;
          issues.push(contextIssue('PRODUCT_IDENTITY_CONFLICT', 'blocking',
            'Cùng một source row đang ánh xạ tới nhiều định danh hàng hóa.', 'Đối chiếu Goldcode/Barcode và nguồn Seasonal.', id || null, name, rowId));
        } else if (!existing.identityConflict) {
          const next = existing.requiredQuantity !== null && requiredQuantity !== null
            ? quantitySum(existing.requiredQuantity, requiredQuantity)
            : null;
          if (next === null && existing.requiredQuantity !== null && requiredQuantity !== null) {
            issues.push(contextIssue('DEMAND_OVERFLOW', 'blocking',
              'Nhu cầu tổng hợp của sản phẩm vượt giới hạn tính toán an toàn.', 'Kiểm tra số lượng trên các cấu hình.', id || null, name, rowId));
          }
          existing.requiredQuantity = next;
        }
        existing.sourceResolved = existing.sourceResolved && reviewLine.sourceStatus === 'available';
        if (id && !existing.giftSetIds.includes(id)) existing.giftSetIds.push(id);
      }
    }

    giftSets.push({
      id: id || 'invalid-gift-set-' + index, name, physicalQuantity: giftSet.physicalQuantity,
      perHamperSummary: perHamper.summary, effectiveBudgetPerHamper,
      extendedQuantity, extendedTotal, lines: setLines,
    });
  }

  const blockingCount = issues.filter((entry) => entry.severity === 'blocking').length;
  const warningCount = issues.filter((entry) => entry.severity === 'warning').length;
  const infoCount = issues.filter((entry) => entry.severity === 'info').length;
  const hasLines = lineCount > 0;
  const totalValue = totalValid && physicalCountValid && giftSets.length > 0 && hasLines ? total : null;
  const quantityVariance = requestedValid && context.requestedHamperQuantity !== null && physicalCountValid
    ? physicalHamperCount - context.requestedHamperQuantity
    : null;

  return {
    contextId: context.id,
    summary: {
      lineCount, itemCount, total: totalValue, unresolvedCount, invalidQuantityCount,
      giftSetCount: giftSets.length, physicalHamperCount,
      requestedHamperQuantity: requestedValid ? context.requestedHamperQuantity : null,
      quantityVariance,
    },
    giftSets, lines, issues, blockingCount, warningCount, infoCount,
    isLocallyReviewable: blockingCount === 0 && physicalHamperCount > 0 && hasLines,
    productDemand: [...demand.values()],
  };
}

/** Compatibility adapter for the current one-basket/one-Gift-Set UI. */
export function buildSingleGiftSetWorkingDraftReview(lines: readonly CompositionLine[]): ContextReviewProjection {
  return buildHamperWorkingContextReview({
    id: 'local-working-context', requestedHamperQuantity: null, budgetPerHamper: null,
    giftSets: [{
      id: 'active-working-gift-set', name: 'Cấu hình đang làm',
      physicalQuantity: 1, budgetOverridePerHamper: null, lines,
    }],
  });
}
