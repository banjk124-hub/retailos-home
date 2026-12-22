import { ChevronRight } from 'lucide-react';
import type { DisplayProduct } from './displayHamperData';
import './display-commercial-shared.css';
import './display-search-desktop.css';
import './display-search-mobile.css';

type Props = { product: DisplayProduct; index: number; onOpen: (product: DisplayProduct) => void };
const money = (value: number) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value) + ' ₫';
const stockQuantity = (value: number) => new Intl.NumberFormat('vi-VN').format(value);

function ProgramMarkers({ product }: { product: DisplayProduct }) {
  if (!product.displayPrice.programTags.length) return null;
  return (
    <span className="display-hamper__program-tags display-search-result__programs display-hamper__price-programs" data-program-tag-anchor>
      {product.displayPrice.programTags.map((tag) => <small className="display-hamper__program-tag" key={tag}>{tag}</small>)}
    </span>
  );
}

function PriceContext({ product }: { product: DisplayProduct }) {
  const hasPrograms = product.displayPrice.programTags.length > 0;
  return (
    <>
      <span className={'display-hamper__price-anchor display-search-result__price-anchor' + (hasPrograms ? ' has-programs' : '')}>
        <span className="display-hamper__price-tag display-search-result__price" data-display-price-value>
          {product.displayPrice.effectiveUnitPrice === null ? 'Chưa rõ giá' : money(product.displayPrice.effectiveUnitPrice)}
        </span>
        <ProgramMarkers product={product} />
      </span>
      {product.displayPrice.presentation === 'discount' && product.displayPrice.discountPercentage !== null && product.displayPrice.regularUnitPrice !== null && (
        <small className="display-search-result__discount display-hamper__discount display-hamper__price-comparison" data-price-reference><s>{money(product.displayPrice.regularUnitPrice)}</s><b className="display-hamper__discount-rate">−{product.displayPrice.discountPercentage}%</b></small>
      )}
    </>
  );
}

function Availability({ product }: { product: DisplayProduct }) {
  if (product.stock !== null && product.stock > 0) {
    return (
      <span className="display-search-result__availability">
        <span className="display-hamper__stock-status is-in-stock" data-display-stock-value>Còn hàng</span>
        <b className="display-hamper__stock-quantity-tag">{stockQuantity(product.stock)}</b>
      </span>
    );
  }
  if (product.stock === 0) return <span className="display-hamper__stock-state-tag is-out-of-stock" data-display-stock-value>Hết hàng</span>;
  return <span className="display-hamper__stock-status is-unknown" data-display-stock-value>Tồn chưa rõ</span>;
}

function Identity({ product }: { product: DisplayProduct }) {
  return (
    <span className="display-search-result__identity">
      <strong className="display-search-result__name">{product.name}</strong>
      <span className="display-search-result__identifiers">{product.goldcode}{product.barcode ? ' · ' + product.barcode : ''}</span>
      <small className="display-search-result__source">{product.source || 'Nguồn Seasonal'}{product.identityAmbiguous ? ' · Định danh trùng cần xác minh' : ''}</small>
    </span>
  );
}

function Commercial({ product }: { product: DisplayProduct }) {
  return (
    <span className="display-search-result__commercial">
      <span className="display-search-result__price-line"><PriceContext product={product} /></span>
      <span className="display-search-result__stock-line"><Availability product={product} /></span>
      {product.displayPrice.presentation === 'special' && product.displayPrice.promotionNote && (
        <span className="display-search-result__special-promotion display-hamper__special-promotion display-hamper__special-promotion--search" data-special-promotion-surface data-display-promotion-note-value>
          <small>ĐIỀU KIỆN</small><span>{product.displayPrice.promotionNote}</span>
        </span>
      )}
    </span>
  );
}

function attributes(product: DisplayProduct, index: number) {
  return {
    'data-display-reveal': 'product',
    'data-product-index': index,
    'data-display-result-id': product.rowId,
    'data-display-price': product.displayPrice.effectiveUnitPrice ?? 'unresolved',
    'data-display-stock': product.stock ?? 'unknown',
    'data-display-promotion-note': product.displayPrice.promotionNote ?? '',
  };
}

/** Desktop Search: horizontal identity/commercial composition. */
export function DisplaySearchDesktopResult({ product, index, onOpen }: Props) {
  return (
    <button type="button" className="display-hamper__result display-search-result display-search-result--desktop" {...attributes(product, index)} onClick={() => onOpen(product)}>
      <span className="display-hamper__result-number display-search-result__index">{String(index + 1).padStart(2, '0')}</span>
      <Identity product={product} />
      <Commercial product={product} />
      <ChevronRight className="display-search-result__chevron" size={18} aria-hidden="true" />
    </button>
  );
}

/** Mobile Search: identity first, commercial facts in a separate footer row. */
export function DisplaySearchMobileResult({ product, index, onOpen }: Props) {
  return (
    <button type="button" className="display-hamper__result display-search-result display-search-result--mobile" {...attributes(product, index)} onClick={() => onOpen(product)}>
      <span className="display-hamper__result-number display-search-result__index">{String(index + 1).padStart(2, '0')}</span>
      <Identity product={product} />
      <ChevronRight className="display-search-result__chevron" size={17} aria-hidden="true" />
      <Commercial product={product} />
    </button>
  );
}
