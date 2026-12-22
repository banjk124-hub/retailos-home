import { ChevronRight } from 'lucide-react';
import type { DisplayProduct } from './displayHamperData';
import './display-search-desktop.css';
import './display-search-mobile.css';

type Props = {
  product: DisplayProduct;
  index: number;
  onOpen: (product: DisplayProduct) => void;
};

function money(value: number): string {
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value) + ' ₫';
}

function stockQuantity(value: number): string {
  return new Intl.NumberFormat('vi-VN').format(value);
}

function ProductPrice({ product }: { product: DisplayProduct }) {
  return product.displayPrice.effectiveUnitPrice === null
    ? <>Chưa rõ giá</>
    : <>{money(product.displayPrice.effectiveUnitPrice)}</>;
}

function ProgramMarkers({ product }: { product: DisplayProduct }) {
  if (!product.displayPrice.programTags.length) return null;
  return <span className="display-hamper__program-tags display-search-result__programs" data-display-program-tags>
    {product.displayPrice.programTags.map((tag) => <small className="display-hamper__program-tag" key={tag}>{tag}</small>)}
  </span>;
}

function PriceContext({ product }: { product: DisplayProduct }) {
  return <>
    <span className="display-search-result__price" data-display-price-value><ProductPrice product={product} /></span>
    <ProgramMarkers product={product} />
    {product.displayPrice.presentation === 'discount'
      && product.displayPrice.discountPercentage !== null
      && product.displayPrice.regularUnitPrice !== null
      && <small className="display-search-result__discount display-hamper__discount">-{product.displayPrice.discountPercentage}% · <s>{money(product.displayPrice.regularUnitPrice)}</s></small>}
  </>;
}

function Availability({ product }: { product: DisplayProduct }) {
  if (product.stock !== null && product.stock > 0) {
    return <span className="display-search-result__availability">
      <span className="display-hamper__stock-status is-in-stock" data-display-stock-value>Còn hàng</span>
      <b className="display-hamper__stock-quantity-tag">{stockQuantity(product.stock)}</b>
    </span>;
  }
  if (product.stock === 0) {
    return <span className="display-hamper__stock-state-tag is-out-of-stock" data-display-stock-value>Hết hàng</span>;
  }
  return <span className="display-hamper__stock-status is-unknown" data-display-stock-value>Tồn chưa rõ</span>;
}

/** Desktop Search: horizontal identity/commercial composition. */
export function DisplaySearchDesktopResult({ product, index, onOpen }: Props) {
  return <button type="button" className="display-hamper__result display-search-result display-search-result--desktop"
    key={product.rowId} data-display-reveal="product" data-product-index={index} data-display-result-id={product.rowId}
    data-display-price={product.displayPrice.effectiveUnitPrice ?? 'unresolved'} data-display-stock={product.stock ?? 'unknown'}
    data-display-promotion-note={product.displayPrice.promotionNote ?? ''} onClick={() => onOpen(product)}>
    <span className="display-hamper__result-number display-search-result__index">{String(index + 1).padStart(2, '0')}</span>
    <span className="display-search-result__identity">
      <strong className="display-search-result__name">{product.name}</strong>
      <span className="display-search-result__identifiers">{product.goldcode}{product.barcode ? ' · ' + product.barcode : ''}</span>
      <small className="display-search-result__source">{product.source || 'Nguồn Seasonal'}{product.identityAmbiguous ? ' · Định danh trùng cần xác minh' : ''}</small>
    </span>
    <span className="display-search-result__commercial">
      <span className="display-search-result__price-line"><PriceContext product={product} /></span>
      <span className="display-search-result__stock-line"><Availability product={product} /></span>
      {product.displayPrice.promotionNote && <small className="display-search-result__note" data-display-promotion-note-value>{product.displayPrice.promotionNote}</small>}
    </span>
    <ChevronRight className="display-search-result__chevron" size={18} aria-hidden="true" />
  </button>;
}

/** Mobile Search: identity first, commercial facts in a separate footer row. */
export function DisplaySearchMobileResult({ product, index, onOpen }: Props) {
  return <button type="button" className="display-hamper__result display-search-result display-search-result--mobile"
    key={product.rowId} data-display-reveal="product" data-product-index={index} data-display-result-id={product.rowId}
    data-display-price={product.displayPrice.effectiveUnitPrice ?? 'unresolved'} data-display-stock={product.stock ?? 'unknown'}
    data-display-promotion-note={product.displayPrice.promotionNote ?? ''} onClick={() => onOpen(product)}>
    <span className="display-hamper__result-number display-search-result__index">{String(index + 1).padStart(2, '0')}</span>
    <span className="display-search-result__identity">
      <strong className="display-search-result__name">{product.name}</strong>
      <span className="display-search-result__identifiers">{product.goldcode}{product.barcode ? ' · ' + product.barcode : ''}</span>
      <small className="display-search-result__source">{product.source || 'Nguồn Seasonal'}{product.identityAmbiguous ? ' · Định danh trùng cần xác minh' : ''}</small>
    </span>
    <ChevronRight className="display-search-result__chevron" size={17} aria-hidden="true" />
    <span className="display-search-result__commercial">
      <span className="display-search-result__price-line"><PriceContext product={product} /></span>
      <span className="display-search-result__stock-line"><Availability product={product} /></span>
      {product.displayPrice.promotionNote && <small className="display-search-result__note" data-display-promotion-note-value>{product.displayPrice.promotionNote}</small>}
    </span>
  </button>;
}
