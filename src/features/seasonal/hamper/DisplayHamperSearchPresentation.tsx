import { Check, Plus } from 'lucide-react';
import { useState } from 'react';
import type { DisplayProduct } from './displayHamperData';
import './display-commercial-shared.css';
import './display-search-desktop.css';
import './display-search-mobile.css';
import './display-search-tablet.css';

type Props = {
  product: DisplayProduct;
  index: number;
  inBasket: boolean;
  canAdd: boolean;
  onOpen: (product: DisplayProduct) => void;
  onAdd: (rowId: string, quantity: number) => Promise<boolean>;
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
  if (product.stock !== null && product.stock <= 0) return <span className="display-hamper__stock-state-tag is-out-of-stock" data-display-stock-value>Hết hàng</span>;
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

function QuickAdd({ product, inBasket, canAdd, onAdd }: Pick<Props, 'product' | 'inBasket' | 'canAdd' | 'onAdd'>) {
  const [adding, setAdding] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const isAdded = inBasket || accepted;
  return (
    <button
      type="button"
      className="display-search-result__add"
      disabled={!canAdd || adding || isAdded}
      aria-busy={adding}
      title={product.identityAmbiguous ? 'Cần xác minh định danh trước khi thêm.' : product.stock === null ? 'Tồn kho chưa rõ. Vẫn có thể thêm làm nhu cầu dự kiến; cần xác nhận ngoại lệ tại Review.' : product.stock <= 0 ? 'Snapshot báo hết hàng. Vẫn có thể thêm làm nhu cầu dự kiến; cần xác nhận ngoại lệ tại Review.' : undefined}
      onClick={(event) => {
        event.stopPropagation();
        if (adding || isAdded) return;
        setAdding(true);
        void onAdd(product.rowId, 1)
          .then((wasAccepted) => setAccepted(wasAccepted))
          .finally(() => setAdding(false));
      }}
      aria-label={isAdded ? product.name + ' đã có trong giỏ' : 'Thêm ' + product.name + ' vào giỏ'}
    >
      {isAdded ? <><Check size={15} /> Đã thêm</> : <><Plus size={15} /> Thêm</>}
    </button>
  );
}

function ResultCard({ product, index, inBasket, canAdd, onOpen, onAdd, platform }: Props & { platform: 'desktop' | 'mobile' | 'tablet' }) {
  return (
    <article
      className={'display-hamper__result display-search-result display-search-result--' + platform}
      {...attributes(product, index)}
      role="group"
      tabIndex={0}
      aria-label={'Mở chi tiết ' + product.name}
      onClick={() => onOpen(product)}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen(product);
        }
      }}
    >
      <span className="display-hamper__result-number display-search-result__index">{String(index + 1).padStart(2, '0')}</span>
      <Identity product={product} />
      <Commercial product={product} />
      <div className="display-search-result__actions">
        <QuickAdd product={product} inBasket={inBasket} canAdd={canAdd} onAdd={onAdd} />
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

/** Tablet Search: larger touch targets and denser two-column discovery cards. */
export function DisplaySearchTabletResult(props: Props) {
  return <ResultCard {...props} platform="tablet" />;
}
