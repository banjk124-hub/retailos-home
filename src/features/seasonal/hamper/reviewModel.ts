import type { CompositionLine, CompositionSummary } from './compositionModel';
import { summarizeComposition } from './compositionModel';

export type ReviewIssueSeverity = 'blocking' | 'warning' | 'info';
export type ReviewIssueCode =
  | 'SOURCE_MISSING' | 'IDENTITY_AMBIGUOUS' | 'SOURCE_CHANGED' | 'SOURCE_UNVERIFIED'
  | 'PRICE_UNRESOLVED' | 'QUANTITY_INVALID' | 'TOTAL_OVERFLOW' | 'COLLECTION_NEEDS_RESOLUTION' | 'COMPOSITION_EMPTY'
  | 'CONTEXT_ID_INVALID' | 'CONTEXT_EMPTY' | 'GIFT_SET_ID_DUPLICATE' | 'GIFT_SET_QUANTITY_INVALID'
  | 'REQUESTED_QUANTITY_INVALID' | 'BUDGET_INVALID' | 'CONTEXT_TOTAL_OVERFLOW' | 'DEMAND_OVERFLOW'
  | 'PRODUCT_IDENTITY_CONFLICT' | 'DUPLICATE_PRODUCT_LINE';
export type ReviewIssue = {
  code: ReviewIssueCode;
  severity: ReviewIssueSeverity;
  rowId: string | null;
  message: string;
  actionHint: string;
};
export type ReviewLine = {
  rowId: string;
  name: string;
  quantity: number;
  unitPrice: number | null;
  lineTotal: number | null;
  sourceStatus: CompositionLine['sourceStatus'];
  collectionState: CompositionLine['collectionState'];
};
export type ReviewProjection = {
  summary: CompositionSummary;
  lines: ReviewLine[];
  issues: ReviewIssue[];
  blockingCount: number;
  warningCount: number;
  isLocallyReviewable: boolean;
};

function issue(code: ReviewIssueCode, severity: ReviewIssueSeverity, rowId: string | null, message: string, actionHint: string): ReviewIssue {
  return { code, severity, rowId, message, actionHint };
}

/** Pure local validation; this is not business approval and does not commit data. */
export function buildReview(lines: readonly CompositionLine[]): ReviewProjection {
  const summary = summarizeComposition(lines);
  const issues: ReviewIssue[] = [];

  if (lines.length === 0) {
    issues.push(issue('COMPOSITION_EMPTY', 'info', null,
      'Giỏ Hamper chưa có sản phẩm.', 'Quay lại tìm và thêm sản phẩm.'));
  }

  for (const line of lines) {
    switch (line.sourceStatus) {
      case 'missing':
        issues.push(issue('SOURCE_MISSING', 'blocking', line.rowId,
          'Không tìm thấy dòng sản phẩm trong nguồn hiện tại.', 'Kiểm tra lại sản phẩm trong danh mục.'));
        break;
      case 'ambiguous':
        issues.push(issue('IDENTITY_AMBIGUOUS', 'blocking', line.rowId,
          'Định danh sản phẩm chưa đủ chắc chắn.', 'Đối chiếu mã hàng và chọn đúng sản phẩm.'));
        break;
      case 'changed':
        issues.push(issue('SOURCE_CHANGED', 'blocking', line.rowId,
          'Thông tin nguồn sản phẩm đã thay đổi.', 'Rà soát lại thông tin và giá hiện tại.'));
        break;
      case 'unverified':
        issues.push(issue('SOURCE_UNVERIFIED', 'blocking', line.rowId,
          'Không đủ dữ liệu để xác định nguyên nhân trạng thái nguồn cũ.', 'Kiểm tra lại sản phẩm trước khi tiếp tục.'));
        break;
    }
    if (line.unitPrice === null || !Number.isFinite(line.unitPrice) || line.unitPrice < 0) {
      issues.push(issue('PRICE_UNRESOLVED', 'blocking', line.rowId,
        'Chưa xác định được đơn giá hợp lệ.', 'Kiểm tra dữ liệu giá trong danh mục.'));
    }
    if (!Number.isSafeInteger(line.quantity) || line.quantity <= 0) {
      issues.push(issue('QUANTITY_INVALID', 'blocking', line.rowId,
        'Số lượng không hợp lệ.', 'Điều chỉnh số lượng về số nguyên dương.'));
    }
    if (line.collectionState === 'needs-resolution') {
      issues.push(issue('COLLECTION_NEEDS_RESOLUTION', 'warning', line.rowId,
        'Dòng hàng đang cần rà soát tình trạng thu gom.', 'Xác nhận lại tình trạng thu gom trong Giỏ Hamper.'));
    }
  }

  if (lines.length > 0 && summary.total === null && summary.unresolvedCount === 0 && summary.invalidQuantityCount === 0) {
    issues.push(issue('TOTAL_OVERFLOW', 'blocking', null,
      'Tổng giá trị vượt giới hạn tính toán an toàn.', 'Kiểm tra lại đơn giá và số lượng.'));
  }

  const blockingCount = issues.filter((entry) => entry.severity === 'blocking').length;
  const warningCount = issues.filter((entry) => entry.severity === 'warning').length;
  return {
    summary,
    lines: lines.map((line) => {
      const validQuantity = Number.isSafeInteger(line.quantity) && line.quantity > 0;
      const validPrice = line.unitPrice !== null && Number.isFinite(line.unitPrice) && line.unitPrice >= 0;
      const candidateLineTotal = line.sourceStatus === 'available' && validQuantity && validPrice
        ? line.unitPrice! * line.quantity : null;
      const lineTotal = candidateLineTotal !== null && Number.isFinite(candidateLineTotal) ? candidateLineTotal : null;
      return {
        rowId: line.rowId, name: line.name, quantity: line.quantity,
        unitPrice: line.unitPrice, lineTotal,
        sourceStatus: line.sourceStatus, collectionState: line.collectionState,
      };
    }),
    issues, blockingCount, warningCount,
    isLocallyReviewable: blockingCount === 0 && lines.length > 0,
  };
}
