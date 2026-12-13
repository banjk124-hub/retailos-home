import { AlertTriangle, Minus, Plus, ShoppingBasket, Trash2 } from 'lucide-react';
import { Icon } from '../../../shared/icons';
import { MotionButton } from '../../../shared/motion';
import { formatHamperMoney, getHamperDraftLineId, type HamperPriceBaseline, type HamperProduct } from './hamperPricing';
import type { HamperDraftItemSnapshot } from './hamperLocalStore';

type PricedLine = {
  draft: HamperDraftItemSnapshot;
  product: HamperProduct | null;
  baseline: HamperPriceBaseline | null;
  priceChanged: boolean;
  stockExceeded: boolean;
};

type Props = {
  draftItems: HamperDraftItemSnapshot[];
  pricedLines: PricedLine[];
  hamperName: string;
  setHamperName: (value: string) => void;
  markDraftDirty: () => void;
  busy: boolean;
  workspaceRestored: boolean;
  onChangeQuantity: (lineId: string, delta: number) => void;
  onRemove: (lineId: string) => void;
  total: number;
  hasUnresolvedLine: boolean;
  changedPriceCount: number;
  hasStockIssue: boolean;
  hasDuplicateGoldcodeLines: boolean;
  error: string;
  conflict: boolean;
  selectedHamper: boolean;
  onReloadLatest: () => void;
  onKeepDraft: () => void;
  canSave: boolean;
  onSave: () => void;
  isOffline: boolean;
};


export default function HamperSelectedProductsPanel({
  draftItems,
  pricedLines,
  hamperName,
  setHamperName,
  markDraftDirty,
  busy,
  workspaceRestored,
  onChangeQuantity,
  onRemove,
  total,
  hasUnresolvedLine,
  changedPriceCount,
  hasStockIssue,
  hasDuplicateGoldcodeLines,
  error,
  conflict,
  selectedHamper,
  onReloadLatest,
  onKeepDraft,
  canSave,
  onSave,
  isOffline,
}: Props) {
  return (
    <section className="tet-hamper-cart" aria-label="Bộ quà đang chọn">
      <header className="tet-hamper-cart__header">
        <div>
          <span className="tet-hamper-kicker">BỘ QUÀ ĐANG TẠO</span>
          <h2>Sản phẩm đã chọn</h2>
        </div>
        <span className="tet-hamper-cart__count">{draftItems.length} sản phẩm</span>
      </header>
      <label className="tet-hamper-name">
        <span>Tên bộ quà</span>
        <input
          value={hamperName}
          maxLength={80}
          disabled={busy || !workspaceRestored}
          onChange={(event) => { setHamperName(event.target.value); markDraftDirty(); }}
          placeholder="Ví dụ: Quà Tết gia đình"
        />
      </label>
      {draftItems.length === 0 ? (
        <div className="tet-hamper-cart__empty">
          <Icon icon={ShoppingBasket} size={28} />
          <strong>Bộ quà chưa có sản phẩm</strong>
          <p>Tìm sản phẩm hoặc quét mã để bắt đầu.</p>
        </div>
      ) : (
        <div className="tet-hamper-cart__items">
          {pricedLines.map((line) => {
            const product = line.product;
            const applied = product?.price.appliedPrice;
            const baseline = line.baseline;
            return (
              <article className="tet-hamper-line" key={getHamperDraftLineId(line.draft)}>
                {product?.imageUrl
                  ? <img src={product.imageUrl} alt="" loading="lazy" />
                  : <div className="tet-hamper-line__image"><Icon icon={ShoppingBasket} size={20} /></div>}
                <div className="tet-hamper-line__body">
                  <strong>{product?.name ?? line.draft.savedItem?.product_name ?? line.draft.goldcode}</strong>
                  <small>Mã hàng {line.draft.goldcode}{product?.source ? ' · ' + product.source : ''}</small>
                  {applied !== null && applied !== undefined
                    ? <span className="tet-hamper-line__price">{formatHamperMoney(applied)} / sản phẩm</span>
                    : <span className="tet-hamper-line__warning">Chưa xác định được giá mới</span>}
                  {line.priceChanged && baseline && applied !== null && applied !== undefined && (
                    <span className="tet-hamper-line__warning">Giá bán đã thay đổi: {formatHamperMoney(baseline.appliedPrice)} → {formatHamperMoney(applied)}. Tổng tiền đã được tính lại.</span>
                  )}
                  {line.stockExceeded && <span className="tet-hamper-line__warning">Tồn hiện tại {product?.stock ?? 'không xác định'} · Đang chọn {line.draft.quantity}</span>}
                  <div className="tet-hamper-quantity">
                    <MotionButton variant="control" type="button" className="tet-hamper-quantity__stepper" aria-label="Giảm số lượng" disabled={busy || !workspaceRestored} onClick={() => onChangeQuantity(getHamperDraftLineId(line.draft), -1)}><Icon icon={Minus} size={14} /></MotionButton>
                    <strong>{line.draft.quantity}</strong>
                    <MotionButton variant="control" type="button" className="tet-hamper-quantity__stepper" aria-label="Tăng số lượng" disabled={busy || !product || product.stock === null || line.draft.quantity >= product.stock} onClick={() => onChangeQuantity(getHamperDraftLineId(line.draft), 1)}><Icon icon={Plus} size={14} /></MotionButton>
                    <MotionButton variant="control" type="button" className="tet-hamper-quantity__remove" aria-label="Xóa sản phẩm" disabled={busy || !workspaceRestored} onClick={() => onRemove(getHamperDraftLineId(line.draft))}><Icon icon={Trash2} size={14} /></MotionButton>
                  </div>
                </div>
                <strong className="tet-hamper-line__total">{applied !== null && applied !== undefined ? formatHamperMoney(applied * line.draft.quantity) : '—'}</strong>
              </article>
            );
          })}
        </div>
      )}
      <div className="tet-hamper-total">
        <span>Tổng tạm tính</span>
        <strong>{hasUnresolvedLine ? 'Chưa xác định' : formatHamperMoney(total)}</strong>
      </div>
      <p className="tet-hamper-stock-note">Số lượng được kiểm tra theo tồn hiện tại. Việc tạo bộ quà không giữ chỗ hoặc trừ tồn.</p>
      {changedPriceCount > 0 && <div className="tet-hamper-alert tet-hamper-alert--warning" role="status">
        <Icon icon={AlertTriangle} size={16} />
        <span>{changedPriceCount} sản phẩm đã thay đổi giá so với lần lưu gần nhất. Tổng tiền đã được tính lại theo giá mới.</span>
      </div>}
      {hasUnresolvedLine && <div className="tet-hamper-alert tet-hamper-alert--warning" role="alert">Có sản phẩm chưa xác định được giá mới. Hãy cập nhật hoặc xóa sản phẩm đó trước khi lưu.</div>}
      {hasStockIssue && <div className="tet-hamper-alert tet-hamper-alert--warning" role="alert">Có sản phẩm vượt tồn hiện tại. Hãy điều chỉnh số lượng trước khi lưu.</div>}
      {hasDuplicateGoldcodeLines && <div className="tet-hamper-alert tet-hamper-alert--warning" role="status">Đã chọn nhiều dòng có cùng GOLDCODE. Catalog và giỏ tạm đã phân biệt từng dòng; cần hoàn tất nâng cấp lưu trữ trước khi có thể lưu/chia sẻ bộ quà này.</div>}
      {error && <div className="tet-hamper-alert tet-hamper-alert--error" role="alert">{error}</div>}
      {conflict && selectedHamper && (
        <div className="tet-hamper-conflict">
          <strong>Bộ quà đã được thay đổi</strong>
          <p>Bản bạn đang làm vẫn được giữ nguyên. Chọn cách tiếp tục.</p>
          <MotionButton variant="control" type="button" className="tet-hamper-conflict__action" onClick={onReloadLatest}>Dùng bản mới nhất</MotionButton>
          <MotionButton variant="control" type="button" className="tet-hamper-conflict__action" onClick={onKeepDraft}>Giữ bản của tôi và lưu tiếp</MotionButton>
        </div>
      )}
      <MotionButton variant="brand" type="button" className="tet-hamper-save" disabled={!canSave} onClick={onSave}>
        {busy ? 'Đang lưu…' : selectedHamper ? 'Lưu thay đổi' : 'Lưu và chia sẻ bộ quà'}
      </MotionButton>
      {isOffline && <p className="tet-hamper-offline">Bạn vẫn có thể tiếp tục chọn sản phẩm. Bộ quà chỉ được chia sẻ sau khi bạn xác nhận lưu khi có mạng.</p>}
    </section>
  );
}
