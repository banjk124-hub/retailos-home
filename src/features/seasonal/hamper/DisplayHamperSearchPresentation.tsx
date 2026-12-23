import { ChevronRight, Minus, Plus } from 'lucide-react';
import { useLayoutEffect, useRef, useState } from 'react';
import type { DisplayProduct } from './displayHamperData';
import './display-commercial-shared.css';
import './display-search-desktop.css';
import './display-search-mobile.css';

type Props = {
  product: DisplayProduct;
  index: number;
  quantity: number;
  canAdd: boolean;
  onOpen: (product: DisplayProduct) => void;
  onAdd: (rowId: string, quantity: number) => Promise<boolean>;
  onQuantityChange: (rowId: string, delta: number) => void;
};
const money = (value: number) => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value) + ' ₫';
const stockQuantity = (value: number) => new Intl.NumberFormat('vi-VN').format(value);

function ProgramMarkers({ product }: { product: DisplayProduct }) {
  if (!product.displayPrice.programTags.length) return null;
  return (
    <span className="display-hamper__program-tags display-search-result__programs display-search-result__price-programs display-hamper__price-programs" data-program-tag-anchor>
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
        <small className="display-search-result__discount display-hamper__discount display-hamper__price-comparison" data-price-reference>
          <s>{money(product.displayPrice.regularUnitPrice)}</s><b className="display-hamper__discount-rate">−{product.displayPrice.discountPercentage}%</b>
        </small>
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
    <div className="display-search-result__identity">
      <strong className="display-search-result__name">{product.name}</strong>
      <span className="display-search-result__identifiers">{product.goldcode}{product.barcode ? ' · ' + product.barcode : ''}</span>
      <small className="display-search-result__source">{product.source || 'Nguồn Seasonal'}{product.identityAmbiguous ? ' · Định danh trùng cần xác minh' : ''}</small>
    </div>
  );
}

function Commercial({ product }: { product: DisplayProduct }) {
  return (
    <div className="display-search-result__commercial">
      <div className="display-search-result__price-line"><PriceContext product={product} /></div>
      <div className="display-search-result__stock-line"><Availability product={product} /></div>
      {product.displayPrice.presentation === 'special' && product.displayPrice.promotionNote && (
        <div className="display-search-result__special-promotion display-hamper__special-promotion display-hamper__special-promotion--search" data-special-promotion-surface data-display-promotion-note-value>
          <small>ĐIỀU KIỆN</small><span>{product.displayPrice.promotionNote}</span>
        </div>
      )}
    </div>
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

function QuickQuantity({ product, quantity, canAdd, onAdd, onQuantityChange }: Pick<Props, 'product' | 'quantity' | 'canAdd' | 'onAdd' | 'onQuantityChange'>) {
  const addFocusRequested = useRef(false);
  const [adding, setAdding] = useState(false);
  const incrementRef = useRef<HTMLButtonElement | null>(null);

  useLayoutEffect(() => {
    if (quantity > 0 && addFocusRequested.current) {
      addFocusRequested.current = false;
      incrementRef.current?.focus({ preventScroll: true });
    }
  }, [quantity]);

  if (quantity > 0) {
    return (
      <div className="display-search-result__stepper" aria-label={'Số lượng ' + product.name}>
        <button type="button" aria-label={'Giảm ' + product.name} disabled={quantity <= 1} onClick={() => onQuantityChange(product.rowId, -1)}><Minus size={14} /></button>
        <output aria-label={'Số lượng hiện tại ' + product.name} aria-live="polite">{quantity}</output>
        <button ref={incrementRef} type="button" aria-label={'Tăng ' + product.name} onClick={() => onQuantityChange(product.rowId, 1)}><Plus size={14} /></button>
      </div>
    );
  }

  return (
    <button
      type="button"
      className="display-search-result__add"
      disabled={!canAdd || adding}
      aria-busy={adding}
      onClick={() => {
        if (adding) return;
        addFocusRequested.current = true;
        setAdding(true);
        void onAdd(product.rowId, 1).then((accepted) => {
          if (!accepted) addFocusRequested.current = false;
        }).catch(() => {
          addFocusRequested.current = false;
        }).finally(() => setAdding(false));
      }}
      aria-label={'Thêm ' + product.name + ' vào giỏ'}
    >
      <Plus size={15} /> Thêm
    </button>
  );
}

function ResultCard({ product, index, quantity, canAdd, onOpen, onAdd, onQuantityChange, platform }: Props & { platform: 'desktop' | 'mobile' }) {
  return (
    <article className={'display-hamper__result display-search-result display-search-result--' + platform} {...attributes(product, index)}>
      <span className="display-hamper__result-number display-search-result__index">{String(index + 1).padStart(2, '0')}</span>
      <Identity product={product} />
      <Commercial product={product} />
      <div className="display-search-result__actions">
        <button type="button" className="display-search-result__detail" onClick={() => onOpen(product)} aria-label={'Xem chi tiết ' + product.name}>
          Chi tiết <ChevronRight size={15} aria-hidden="true" />
        </button>
        <QuickQuantity product={product} quantity={quantity} canAdd={canAdd} onAdd={onAdd} onQuantityChange={onQuantityChange} />
      </div>
    </article>
  );
}

/** Desktop Search: content-driven grid card with independent Detail and Quick Add controls. */
export function DisplaySearchDesktopResult(props: Props) {
  return <ResultCard {...props} platform="desktop" />;
}

/** Mobile Search: touch-first single-column card with the same business actions. */
export function DisplaySearchMobileResult(props: Props) {
  return <ResultCard {...props} platform="mobile" />;
}
