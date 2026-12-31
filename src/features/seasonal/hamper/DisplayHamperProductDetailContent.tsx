import type { Dispatch, Ref, SetStateAction } from 'react';
import './display-commercial-shared.css';
import { Check, Minus, Plus, X } from 'lucide-react';
import type { RetailPlatform } from '../../../shared/platform/platformCapabilities';
import type { DisplayProduct } from './displayHamperData';

type Props = {
  platform: RetailPlatform;
  detail: DisplayProduct;
  quantity: number;
  setQuantity: Dispatch<SetStateAction<number>>;
  addButtonRef: Ref<HTMLButtonElement>;
  addAccepted: boolean;
  detailUnavailable: boolean;
  interactionLocked?: boolean;
  addToHamper: () => void | Promise<void>;
  close: () => void;
};

const money = (value: number) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value) + ' ₫';
const stockQuantity = (value: number) => new Intl.NumberFormat('vi-VN').format(value);
const stockTone = (value: number | null) => value === null ? 'is-unknown' : value > 0 ? 'is-in-stock' : 'is-out-of-stock';

function ProgramMarkers({ detail }: { detail: DisplayProduct }) {
  if (!detail.displayPrice.programTags.length) return null;
  return (
    <span className="display-hamper__program-tags display-hamper__detail-program-tags display-hamper__price-programs" data-program-tag-anchor>
      {detail.displayPrice.programTags.map((tag) => <small className="display-hamper__program-tag" key={tag}>{tag}</small>)}
    </span>
  );
}

function PriceValue({ detail }: { detail: DisplayProduct }) {
  const hasPrograms = detail.displayPrice.programTags.length > 0;
  return (
    <div className="display-hamper__detail-price-value" data-detail-motion="price-group">
      <span>{detail.displayPrice.presentation === 'discount' ? 'Giá chương trình' : detail.displayPrice.presentation === 'special' ? 'Giá áp dụng' : 'Giá bán'}</span>
      <span className={'display-hamper__price-anchor display-hamper__detail-price-anchor' + (hasPrograms ? ' has-programs' : '')}>
        <strong className="display-hamper__detail-price-tag" data-detail-motion="price-value">
          {detail.displayPrice.effectiveUnitPrice === null ? 'Chưa xác định' : money(detail.displayPrice.effectiveUnitPrice)}
        </strong>
        <ProgramMarkers detail={detail} />
      </span>
      {detail.displayPrice.presentation === 'discount' && detail.displayPrice.discountPercentage !== null && detail.displayPrice.regularUnitPrice !== null && (
        <small className="display-hamper__discount-detail display-hamper__price-comparison" data-price-reference>
          <s>{money(detail.displayPrice.regularUnitPrice)}</s><b className="display-hamper__discount-rate">−{detail.displayPrice.discountPercentage}%</b>
        </small>
      )}
    </div>
  );
}

function StockValue({ detail }: { detail: DisplayProduct }) {
  return (
    <div className="display-hamper__detail-stock" data-detail-motion="stock-group">
      <span>Tình trạng hàng</span>
      {detail.stock !== null && detail.stock > 0 && (
        <span className="display-hamper__detail-stock-value" data-stock-value-layout="inline">
          <strong className="is-in-stock" data-detail-motion="stock-state">Còn hàng</strong>
          <b className="display-hamper__stock-quantity-tag">{stockQuantity(detail.stock)}</b>
        </span>
      )}
      {detail.stock !== null && detail.stock <= 0 && <strong className="display-hamper__stock-state-tag is-out-of-stock" data-detail-motion="stock-state">Hết hàng</strong>}
      {detail.stock === null && <strong className="is-unknown" data-detail-motion="stock-state">Tồn chưa rõ</strong>}
    </div>
  );
}

function Identifiers({ detail }: { detail: DisplayProduct }) {
  return (
    <div className="display-hamper__detail-identifiers" data-detail-motion="identifiers">
      <span>Goldcode <b data-detail-motion="code-value">{detail.goldcode || '—'}</b></span>
      <span>Barcode <b data-detail-motion="code-value">{detail.barcode || '—'}</b></span>
    </div>
  );
}

function Disclosure({ detail }: { detail: DisplayProduct }) {
  if (!(detail.information || detail.sourceUpdatedAt || detail.identityMode || detail.displayPrice.raw)) return null;
  return (
    <details key={detail.rowId} className="display-hamper__detail-disclosure" data-detail-motion="disclosure-trigger">
      <summary><span>Thông tin bổ sung</span><small>Mô tả, giá và thông tin cập nhật</small></summary>
      <div className="display-hamper__detail-disclosure-content">
        {detail.information && <section className="display-hamper__detail-information"><span>THÔNG TIN SẢN PHẨM</span><p>{detail.information}</p></section>}
        {detail.displayPrice.raw && <details className="display-hamper__source-price"><summary>Giá theo dữ liệu hiện có</summary><p>{detail.displayPrice.raw}</p></details>}
        <div className="display-hamper__detail-source">
          <span>Cập nhật lúc</span><b>{detail.sourceUpdatedAt || 'Không có thông tin'}</b>
          <span>Mã hàng</span><b>{detail.identityAmbiguous ? 'Mã hàng chưa rõ · Chưa thể chọn' : detail.identityMode === 'goldcode' ? 'Theo mã hàng' : 'Theo mã hàng và mã vạch'}</b>
        </div>
      </div>
    </details>
  );
}

function AddAction(props: Props) {
  // Stock is availability evidence for Review, not an Add eligibility gate.
  // Only a missing source row or ambiguous identity prevents demand selection.
  const blocked = props.detailUnavailable || props.detail.identityAmbiguous || props.interactionLocked === true;
  const label = props.interactionLocked ? 'Đang xác minh lần lưu trước'
    : props.detailUnavailable ? 'Sản phẩm không còn trong danh sách'
      : props.detail.identityAmbiguous ? 'Cần kiểm tra mã hàng'
        : props.addAccepted ? 'Đã thêm vào Giỏ Hamper' : 'Thêm vào Giỏ Hamper';
  const stockHint = props.detail.stock === null
    ? 'Chưa rõ số lượng tồn. Bạn vẫn có thể thêm vào giỏ dự kiến và kiểm tra lại trước khi lưu.'
    : props.detail.stock <= 0
      ? 'Theo số liệu hiện có, sản phẩm đang hết hàng. Bạn vẫn có thể thêm vào giỏ dự kiến rồi xác nhận ở bước rà soát.'
      : undefined;
  return (
    <div className="display-hamper__detail-add" data-detail-motion="primary-action">
      <div className="display-hamper__quantity">
        <button type="button" disabled={props.interactionLocked} onClick={() => props.setQuantity((value) => Math.max(1, value - 1))} aria-label="Giảm số lượng"><Minus size={14} /></button>
        <b>{props.quantity}</b>
        <button type="button" disabled={props.interactionLocked} onClick={() => props.setQuantity((value) => value + 1)} aria-label="Tăng số lượng"><Plus size={14} /></button>
      </div>
      <div className="display-hamper__add-control">
        <button
          ref={props.addButtonRef}
          type="button"
          className={'display-hamper__add' + (props.addAccepted ? ' is-accepted' : '') + (blocked ? ' is-blocked' : '')}
          disabled={blocked}
          aria-label={label}
          title={blocked ? 'Không thể thêm vì sản phẩm không còn trong danh sách hoặc mã hàng chưa rõ.' : stockHint}
          onClick={() => void props.addToHamper()}
        >
          <span className="display-hamper__add-icon">{blocked ? <X size={16} /> : props.addAccepted ? <Check size={16} /> : <Plus size={16} />}</span>
          <span>{label}</span>
        </button>
      </div>
    </div>
  );
}

export function DisplayHamperProductDetailContent(props: Props) {
  const detail = props.detail;
  const heading = (
    <>
      <span className="display-hamper__detail-kicker" data-detail-motion="context">PRODUCT DETAIL · {detail.source || 'SEASONAL'}</span>
      <h2 id="display-detail-title" data-detail-motion="product-name">{detail.name}</h2>
    </>
  );
  const identifiers = <Identifiers detail={detail} />;
  const commercial = (
    <div className="display-hamper__detail-price" data-detail-motion="commercial-facts" data-price-state={detail.displayPrice.presentation} data-stock-state={stockTone(detail.stock)}>
      <PriceValue detail={detail} />
      <StockValue detail={detail} />
    </div>
  );
  const disclosure = <Disclosure detail={detail} />;
  const note = detail.displayPrice.presentation === 'special' && detail.displayPrice.promotionNote && (
    <div className="display-hamper__special-promotion display-hamper__special-promotion--detail" data-special-promotion-surface data-detail-motion="promotion-context">
      <small>ĐIỀU KIỆN KHUYẾN MÃI</small><span>{detail.displayPrice.promotionNote}</span>
    </div>
  );
  const add = <AddAction {...props} />;

  if (props.platform === 'desktop') {
    return (
      <div className="display-hamper__sheet display-hamper__sheet--detail-desktop">
        <div className="display-hamper__sheet-handle" />
        <header className="display-hamper__detail-desktop-header">{heading}<span>PRODUCT RECORD</span></header>
        <button type="button" className="display-hamper__sheet-close" data-dialog-initial-focus onClick={props.close} aria-label="Đóng chi tiết"><X size={18} /></button>
        <div className="display-hamper__detail-scroll-content display-hamper__detail-scroll-content--desktop">
          <section className="display-hamper__detail-desktop-identity">{identifiers}</section>
          <section className="display-hamper__detail-desktop-commercial">{commercial}{note}</section>
          {disclosure}
        </div>
        {add}
      </div>
    );
  }

  if (props.platform === 'tablet') {
    return (
      <div className="display-hamper__sheet display-hamper__sheet--detail-tablet">
        <header className="display-hamper__detail-tablet-header">
          <div>{heading}<span>THÔNG TIN SẢN PHẨM</span></div>
          <button type="button" className="display-hamper__sheet-close" data-dialog-initial-focus onClick={props.close} aria-label="Đóng chi tiết"><X size={18} /></button>
        </header>
        <div className="display-hamper__detail-tablet-grid">
          <section className="display-hamper__detail-tablet-identity">{identifiers}</section>
          <section className="display-hamper__detail-tablet-commercial">{commercial}{note}</section>
          <section className="display-hamper__detail-tablet-supporting">{disclosure}</section>
        </div>
        {add}
      </div>
    );
  }

  return (
    <div className="display-hamper__sheet display-hamper__sheet--detail-mobile">
      <div className="display-hamper__sheet-handle" />
      <button type="button" className="display-hamper__sheet-close" data-dialog-initial-focus onClick={props.close} aria-label="Đóng chi tiết"><X size={18} /></button>
      <div className="display-hamper__detail-scroll-content display-hamper__detail-scroll-content--mobile">
        <header className="display-hamper__detail-mobile-header">{heading}</header>
        {identifiers}
        <section className="display-hamper__detail-mobile-commercial">{commercial}{note}</section>
        {disclosure}
      </div>
      {add}
    </div>
  );
}
